/**
 * Ask VoltPulse — AI layer with whitelisted function calling.
 *
 * Design decision (interview talking point):
 * The LLM never writes or executes Mongo queries. It only picks from a fixed
 * catalog of tools. Each tool maps to a hand-written aggregation. We validate
 * args against allowlists before running anything. This is how we "validate
 * AI-generated output instead of blindly accepting suggestions."
 *
 * Provider: Google Gemini (free tier) — switched from OpenAI to keep the
 * project entirely free. The whitelisted-tool architecture is identical.
 */

const Dealer = require('../models/Dealer');
const Vehicle = require('../models/Vehicle');
const ServiceTicket = require('../models/ServiceTicket');
const WarrantyClaim = require('../models/WarrantyClaim');
const TelemetryReading = require('../models/TelemetryReading');
const { REGIONS } = require('../models/Dealer');
const { PRODUCT_LINES } = require('../models/Vehicle');

const ALLOWED_REGIONS = new Set(REGIONS);
const ALLOWED_LINES = new Set(PRODUCT_LINES);
const ALLOWED_PRIORITIES = new Set(['low', 'medium', 'high', 'critical']);

const TOOL_CATALOG = [
  {
    name: 'dealers_behind_target',
    description: 'List dealers whose monthly sales are below their monthly target. Optionally filter by region.',
    parameters: {
      type: 'object',
      properties: {
        region: { type: 'string', enum: REGIONS },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: 'sla_breaches',
    description: 'Find open service tickets that have breached their SLA due date. Optionally filter by region or priority.',
    parameters: {
      type: 'object',
      properties: {
        region: { type: 'string', enum: REGIONS },
        priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: 'low_battery_health',
    description: 'List vehicles with battery State of Health (SoH) below a threshold. Useful for warranty/AMC risk.',
    parameters: {
      type: 'object',
      properties: {
        maxSoh: { type: 'number', minimum: 50, maximum: 95 },
        productLine: { type: 'string', enum: PRODUCT_LINES },
        region: { type: 'string', enum: REGIONS },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: 'dealer_scorecard',
    description: 'Rank dealers by sales vs target and SLA compliance for a leaderboard.',
    parameters: {
      type: 'object',
      properties: {
        region: { type: 'string', enum: REGIONS },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: 'ticket_volume_by_line',
    description: 'Summarize open and closed service ticket counts grouped by product line (Montra, Cellestial, Rhino).',
    parameters: {
      type: 'object',
      properties: {
        region: { type: 'string', enum: REGIONS },
        days: { type: 'integer', minimum: 7, maximum: 90 },
      },
    },
  },
  {
    name: 'warranty_claim_stats',
    description: 'Summarize warranty claim counts and approval rate, optionally by region or product line.',
    parameters: {
      type: 'object',
      properties: {
        region: { type: 'string', enum: REGIONS },
        productLine: { type: 'string', enum: PRODUCT_LINES },
      },
    },
  },
  {
    name: 'fleet_account_health',
    description: 'Show vehicles and average battery SoH for enterprise/fleet accounts (e.g. cement, logistics).',
    parameters: {
      type: 'object',
      properties: {
        fleetAccount: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
  },
];

const sanitizeArgs = (name, raw = {}) => {
  const args = {};
  const limit = Math.min(50, Math.max(1, parseInt(raw.limit, 10) || 10));

  if (raw.region) {
    if (!ALLOWED_REGIONS.has(raw.region)) {
      throw Object.assign(new Error(`Region "${raw.region}" is not in the allowlist`), { statusCode: 400 });
    }
    args.region = raw.region;
  }
  if (raw.productLine) {
    if (!ALLOWED_LINES.has(raw.productLine)) {
      throw Object.assign(new Error(`Product line "${raw.productLine}" is not allowed`), { statusCode: 400 });
    }
    args.productLine = raw.productLine;
  }
  if (raw.priority) {
    if (!ALLOWED_PRIORITIES.has(raw.priority)) {
      throw Object.assign(new Error(`Priority "${raw.priority}" is not allowed`), { statusCode: 400 });
    }
    args.priority = raw.priority;
  }
  if (raw.maxSoh != null) {
    const maxSoh = Number(raw.maxSoh);
    if (Number.isNaN(maxSoh) || maxSoh < 50 || maxSoh > 95) {
      throw Object.assign(new Error('maxSoh must be between 50 and 95'), { statusCode: 400 });
    }
    args.maxSoh = maxSoh;
  }
  if (raw.days != null) {
    args.days = Math.min(90, Math.max(7, parseInt(raw.days, 10) || 30));
  }
  if (raw.fleetAccount && typeof raw.fleetAccount === 'string') {
    args.fleetAccount = raw.fleetAccount.slice(0, 80).replace(/[^\w\s&.-]/g, '');
  }
  args.limit = limit;
  return args;
};

const executeTool = async (name, rawArgs, scopeFilter = {}) => {
  if (!TOOL_CATALOG.find((t) => t.name === name)) {
    throw Object.assign(new Error(`Tool "${name}" is not in the whitelist`), { statusCode: 400 });
  }

  const args = sanitizeArgs(name, rawArgs);

  switch (name) {
    case 'dealers_behind_target': {
      const match = { isActive: true, ...scopeFilter };
      if (args.region) match.region = args.region;
      const dealers = await Dealer.aggregate([
        { $match: match },
        { $addFields: { gap: { $subtract: ['$monthlyTarget', '$monthlySales'] } } },
        { $match: { gap: { $gt: 0 } } },
        { $sort: { gap: -1 } },
        { $limit: args.limit },
        {
          $project: {
            name: 1,
            code: 1,
            region: 1,
            category: 1,
            monthlySales: 1,
            monthlyTarget: 1,
            slaCompliancePct: 1,
            gap: 1,
            salesPct: {
              $round: [{ $multiply: [{ $divide: ['$monthlySales', '$monthlyTarget'] }, 100] }, 0],
            },
          },
        },
      ]);
      return { tool: name, args, rows: dealers };
    }

    case 'sla_breaches': {
      const match = {
        status: { $nin: ['resolved', 'closed'] },
        slaDueAt: { $lt: new Date() },
        ...scopeFilter,
      };
      if (args.region) match.region = args.region;
      if (args.priority) match.priority = args.priority;
      const tickets = await ServiceTicket.find(match)
        .populate('dealer', 'name code')
        .sort({ slaDueAt: 1 })
        .limit(args.limit)
        .select('ticketId title priority status slaDueAt vin productLine region dealer');
      return { tool: name, args, rows: tickets };
    }

    case 'low_battery_health': {
      const match = { status: { $ne: 'decommissioned' }, ...scopeFilter };
      match.latestSoh = { $lte: args.maxSoh || 85 };
      if (args.productLine) match.productLine = args.productLine;
      if (args.region) match.region = args.region;
      const vehicles = await Vehicle.find(match)
        .populate('dealer', 'name code')
        .sort({ latestSoh: 1 })
        .limit(args.limit)
        .select('vin productLine model latestSoh chargeCycles latestRangeKm customerName fleetAccount dealer region');
      return { tool: name, args, rows: vehicles };
    }

    case 'dealer_scorecard': {
      const match = { isActive: true, ...scopeFilter };
      if (args.region) match.region = args.region;
      const dealers = await Dealer.aggregate([
        { $match: match },
        {
          $addFields: {
            salesPct: {
              $cond: [
                { $eq: ['$monthlyTarget', 0] },
                0,
                { $round: [{ $multiply: [{ $divide: ['$monthlySales', '$monthlyTarget'] }, 100] }, 0] },
              ],
            },
            score: {
              $add: [
                {
                  $cond: [
                    { $eq: ['$monthlyTarget', 0] },
                    0,
                    { $multiply: [{ $divide: ['$monthlySales', '$monthlyTarget'] }, 50] },
                  ],
                },
                { $multiply: [{ $divide: ['$slaCompliancePct', 100] }, 50] },
              ],
            },
          },
        },
        { $sort: { score: -1 } },
        { $limit: args.limit },
        {
          $project: {
            name: 1,
            code: 1,
            region: 1,
            category: 1,
            monthlySales: 1,
            monthlyTarget: 1,
            slaCompliancePct: 1,
            openTickets: 1,
            salesPct: 1,
            score: { $round: ['$score', 1] },
          },
        },
      ]);
      return { tool: name, args, rows: dealers };
    }

    case 'ticket_volume_by_line': {
      const since = new Date();
      since.setDate(since.getDate() - (args.days || 30));
      const match = { createdAt: { $gte: since }, ...scopeFilter };
      if (args.region) match.region = args.region;
      const rows = await ServiceTicket.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$productLine',
            total: { $sum: 1 },
            open: {
              $sum: { $cond: [{ $in: ['$status', ['open', 'assigned', 'in_progress', 'waiting_parts']] }, 1, 0] },
            },
            resolved: {
              $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] },
            },
            avgResolutionHours: {
              $avg: {
                $cond: [
                  { $ifNull: ['$resolvedAt', false] },
                  { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60] },
                  null,
                ],
              },
            },
          },
        },
        { $sort: { total: -1 } },
      ]);
      return { tool: name, args, rows };
    }

    case 'warranty_claim_stats': {
      const match = { ...scopeFilter };
      if (args.region) match.region = args.region;
      if (args.productLine) match.productLine = args.productLine;
      const rows = await WarrantyClaim.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$claimAmount' },
          },
        },
      ]);
      const total = rows.reduce((s, r) => s + r.count, 0);
      const approved = rows.find((r) => r._id === 'approved' || r._id === 'paid');
      const approvedCount = rows
        .filter((r) => ['approved', 'paid'].includes(r._id))
        .reduce((s, r) => s + r.count, 0);
      return {
        tool: name,
        args,
        rows,
        summary: {
          total,
          approvedCount,
          approvalRatePct: total ? Math.round((approvedCount / total) * 100) : 0,
        },
      };
    }

    case 'fleet_account_health': {
      const match = {
        customerType: { $in: ['fleet', 'enterprise'] },
        ...scopeFilter,
      };
      if (args.fleetAccount) {
        match.fleetAccount = new RegExp(args.fleetAccount, 'i');
      }
      const rows = await Vehicle.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$fleetAccount',
            vehicles: { $sum: 1 },
            avgSoh: { $avg: '$latestSoh' },
            minSoh: { $min: '$latestSoh' },
            productLines: { $addToSet: '$productLine' },
          },
        },
        { $sort: { vehicles: -1 } },
        { $limit: args.limit },
        {
          $project: {
            fleetAccount: '$_id',
            vehicles: 1,
            avgSoh: { $round: ['$avgSoh', 1] },
            minSoh: 1,
            productLines: 1,
            _id: 0,
          },
        },
      ]);
      return { tool: name, args, rows };
    }

    default:
      throw Object.assign(new Error('Unhandled tool'), { statusCode: 500 });
  }
};

const keywordRouter = (question) => {
  const q = question.toLowerCase();
  if (q.includes('sla') || q.includes('breach') || q.includes('overdue')) {
    return { name: 'sla_breaches', args: { limit: 10 } };
  }
  if (q.includes('scorecard') || q.includes('leaderboard') || q.includes('top dealer')) {
    return { name: 'dealer_scorecard', args: { limit: 10 } };
  }
  if (q.includes('battery') || q.includes('soh') || q.includes('health')) {
    return { name: 'low_battery_health', args: { maxSoh: 85, limit: 10 } };
  }
  if (q.includes('warranty') || q.includes('claim')) {
    return { name: 'warranty_claim_stats', args: {} };
  }
  if (q.includes('fleet') || q.includes('ultratech') || q.includes('cement') || q.includes('enterprise')) {
    return { name: 'fleet_account_health', args: { limit: 10 } };
  }
  if (q.includes('ticket') || q.includes('volume') || q.includes('montra') || q.includes('rhino')) {
    return { name: 'ticket_volume_by_line', args: { days: 30 } };
  }
  if (q.includes('behind') || q.includes('target') || q.includes('sales')) {
    return { name: 'dealers_behind_target', args: { limit: 10 } };
  }
  return { name: 'dealer_scorecard', args: { limit: 8 } };
};

/**
 * Use Gemini (Google Generative AI) for function-calling tool selection.
 * The model picks from our TOOL_CATALOG — it never writes raw queries.
 */
const callGeminiForTool = async (question) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  // Convert our tool catalog to Gemini function declaration format
  const functionDeclarations = TOOL_CATALOG.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.parameters,
  }));

  const body = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `You are Ask VoltPulse for TI Clean Mobility ops. Pick exactly one tool from the provided functions to answer this question. Never invent SQL or Mongo queries. Prefer tools that match dealer SLA, battery SoH, warranty, and fleet health.\n\nQuestion: ${question}`,
          },
        ],
      },
    ],
    tools: [
      {
        functionDeclarations,
      },
    ],
    toolConfig: {
      functionCallingConfig: {
        mode: 'ANY',
      },
    },
  };

  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw Object.assign(new Error(`Gemini error: ${text}`), { statusCode: 502 });
  }

  const data = await response.json();

  // Extract the function call from Gemini response
  const candidate = data.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const fnCall = parts.find((p) => p.functionCall);

  if (!fnCall) return null;

  return {
    name: fnCall.functionCall.name,
    args: fnCall.functionCall.args || {},
    provider: 'gemini',
  };
};

const narrateResult = (question, result) => {
  const count = Array.isArray(result.rows) ? result.rows.length : 0;
  const lines = [
    `Interpreted as tool \`${result.tool}\` with validated args ${JSON.stringify(result.args)}.`,
    `Returned ${count} row(s) from a whitelisted aggregation — no LLM-authored query was executed.`,
  ];

  if (result.summary) {
    lines.push(
      `Summary: ${result.summary.total || 0} claims, approval rate ${result.summary.approvalRatePct ?? 0}%.`
    );
  }

  if (count > 0 && result.tool === 'dealers_behind_target') {
    const top = result.rows[0];
    lines.push(
      `Largest gap: ${top.name} (${top.region}) — ${top.monthlySales}/${top.monthlyTarget} units (${top.salesPct}%).`
    );
  }
  if (count > 0 && result.tool === 'low_battery_health') {
    const top = result.rows[0];
    lines.push(`Lowest SoH: ${top.vin} at ${top.latestSoh}% (${top.productLine}).`);
  }
  if (count > 0 && result.tool === 'sla_breaches') {
    lines.push(`${count} open ticket(s) past SLA — prioritize critical/high first.`);
  }

  lines.push(`Question received: "${question.trim()}"`);
  return lines.join('\n');
};

const askVoltPulse = async (question, user) => {
  if (!question || question.trim().length < 3) {
    throw Object.assign(new Error('Ask a more specific question'), { statusCode: 400 });
  }

  const scopeFilter = {};
  if (user.role === 'dealer' || user.role === 'technician') {
    scopeFilter.dealer = user.dealer?._id || user.dealer;
  } else if (user.role === 'regional_manager' && user.region) {
    scopeFilter.region = user.region;
  }

  let selection;
  let routingMode = 'keyword_fallback';
  try {
    selection = await callGeminiForTool(question);
    if (selection) routingMode = 'gemini_function_call';
  } catch (err) {
    console.warn('Gemini tool routing failed, using keyword fallback:', err.message);
  }

  if (!selection) {
    selection = { ...keywordRouter(question), provider: 'keyword_fallback' };
  }

  const result = await executeTool(selection.name, selection.args, scopeFilter);
  const answer = narrateResult(question, result);

  return {
    answer,
    routingMode,
    provider: selection.provider,
    validation: {
      toolWhitelisted: true,
      argsSanitized: true,
      rawQueryExecuted: false,
      note: 'LLM can only select from TOOL_CATALOG; args are allowlist-validated before aggregation runs.',
    },
    toolUsed: result.tool,
    args: result.args,
    data: result.rows,
    summary: result.summary || null,
    availableTools: TOOL_CATALOG.map((t) => t.name),
  };
};

const generateDigestText = async (scopeLabel, metrics) => {
  const fallback = [
    `Weekly ops digest for ${scopeLabel}`,
    `• Open tickets: ${metrics.openTickets ?? 0}`,
    `• SLA breaches: ${metrics.slaBreaches ?? 0}`,
    `• Avg battery SoH: ${metrics.avgSoh ?? 'n/a'}%`,
    `• Sales vs target: ${metrics.salesVsTarget ?? 'n/a'}%`,
    `• Pending warranty claims: ${metrics.pendingClaims ?? 0}`,
    '',
    'Recommended focus: clear SLA breaches first, then review vehicles with SoH < 85% for AMC outreach.',
    'Status: DRAFT — requires human review before sharing with dealers.',
  ].join('\n');

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fallback;

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `You are an ops assistant for TI Clean Mobility (Montra / Cellestial / Rhino EV brands). Write a concise weekly ops digest. Use bullet points. Do not invent numbers — only use the metrics provided. End with 2 action items. Mark as DRAFT pending human approval.\n\nScope: ${scopeLabel}\nMetrics: ${JSON.stringify(metrics)}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3,
        },
      }),
    });
    if (!response.ok) return fallback;
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || fallback;
  } catch {
    return fallback;
  }
};

const summarizeWarrantyClaim = async (claim) => {
  const fallback = [
    `Claim ${claim.claimId} — ${claim.productLine} / ${claim.vin}`,
    `Issue: ${claim.issueSummary}`,
    `Amount: ₹${Number(claim.claimAmount).toLocaleString('en-IN')}`,
    'AI draft summary: Review battery/warranty eligibility against delivery and AMC dates before approval.',
    'Status: DRAFT — human review required.',
  ].join('\n');

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fallback;

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Summarize this EV warranty claim for a TI Clean Mobility reviewer in 4 short bullets. Flag missing docs or risk. Do not approve or reject — draft only.\n\n${JSON.stringify(claim)}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
        },
      }),
    });
    if (!response.ok) return fallback;
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || fallback;
  } catch {
    return fallback;
  }
};

module.exports = {
  TOOL_CATALOG,
  executeTool,
  askVoltPulse,
  generateDigestText,
  summarizeWarrantyClaim,
  sanitizeArgs,
};
