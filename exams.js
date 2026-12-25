/* Exam registry: one entry per certification. Plain data, no DOM, so the browser and the Node tests share it.
 * Domains, weights and objective titles follow the official exam guides (Anthropic Partner Academy):
 *   CCAR-F v1.1, CCAR-P v1.1 (effective 7 Dec 2026), CCDV-F v1.1 (effective 7 Dec 2026), CCDV-P v1.0.
 * Objective titles are short paraphrases, not the guides' wording. Question text is original.
 * Objective ids: CCAR-F keeps "O1".."O29" because that is how its score report is parsed.
 * The other exams use "domain.number", for example "3.2". */
(function (root) {
  "use strict";

  const obj = (d, list) => list.map((t, i) => ({ id: `${d}.${i + 1}`, d, t }));
  const objs = (...groups) => groups.flat();

  const CCAR_F_OBJ = [
    { id: "O1", d: 1, t: "Orchestration safeguards: every session ends resolved or escalated" },
    { id: "O2", d: 1, t: "Structured handoff packages" },
    { id: "O3", d: 1, t: "Session resumption and targeted re-analysis" },
    { id: "O4", d: 1, t: "Dynamic task decomposition" },
    { id: "O5", d: 1, t: "PreToolUse / PostToolUse hooks for business rules" },
    { id: "O6", d: 1, t: "Agentic loop and stop_reason" },
    { id: "O13", d: 2, t: "Codebase exploration with Grep, Glob, Read" },
    { id: "O14", d: 2, t: "MCP server scope: project vs user" },
    { id: "O26", d: 2, t: "Structured MCP error handling" },
    { id: "O27", d: 2, t: "Tool descriptions and disambiguation" },
    { id: "O28", d: 2, t: "MCP integration, env var expansion, discovery" },
    { id: "O29", d: 2, t: "tool_choice and prerequisite sequencing" },
    { id: "O7", d: 3, t: "Custom slash commands: project vs user" },
    { id: "O8", d: 3, t: "Iterative refinement workflows" },
    { id: "O9", d: 3, t: "Plan mode vs direct execution" },
    { id: "O10", d: 3, t: "Settings permissions / hooks vs CLAUDE.md" },
    { id: "O11", d: 3, t: "Choosing the configuration mechanism" },
    { id: "O12", d: 3, t: "PostToolUse hooks for formatting, linting, tests" },
    { id: "O16", d: 3, t: "@ references vs CLAUDE.md vs inline context" },
    { id: "O20", d: 4, t: "Synchronous vs Message Batches API" },
    { id: "O21", d: 4, t: "Most reliable structured output method" },
    { id: "O22", d: 4, t: "Schema design: optional, nullable, enums" },
    { id: "O23", d: 4, t: "Tool use with JSON schema, tool_choice" },
    { id: "O24", d: 4, t: "Extraction accuracy: few-shot, normalisation" },
    { id: "O25", d: 4, t: "Feedback loops from structured error metadata" },
    { id: "O15", d: 5, t: "Context strategies for long exploration" },
    { id: "O17", d: 5, t: "Stateless API: conversation history" },
    { id: "O18", d: 5, t: "Escalation criteria, honouring human requests" },
    { id: "O19", d: 5, t: "Human review routing and confidence" },
  ];

  const EXAMS = [
    {
      id: "ccar-f", code: "CCAR-F", name: "Architect – Foundations", level: "Foundations", track: "Architect",
      blurb: "Agentic architecture, tool design and MCP, Claude Code configuration, structured output, and context reliability.",
      items: 60, minutes: 120, pass: 720, fullLen: 60, secsPerQ: 120, drawScenarios: 4, guideSamples: 12, objectiveReport: true,
      hasReport: true, hasNotes: true, bank: "questions/ccar-f.json",
      guide: "https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf",
      domains: {
        1: { n: "Agentic Architecture & Orchestration", w: 27 },
        2: { n: "Tool Design & MCP Integration", w: 18 },
        3: { n: "Claude Code Configuration & Workflows", w: 20 },
        4: { n: "Prompt Engineering & Structured Output", w: 20 },
        5: { n: "Context Management & Reliability", w: 15 },
      },
      objectives: CCAR_F_OBJ,
    },
    {
      id: "ccar-p", code: "CCAR-P", name: "Architect – Professional", level: "Professional", track: "Architect",
      blurb: "Design, evaluate and govern production Claude solutions: deployment surfaces, evaluation, risk, compliance and stakeholder communication.",
      items: 70, scored: 60, minutes: 120, pass: 720, fullLen: 70, secsPerQ: 7200 / 70, guideSamples: 3,
      hasReport: true, hasNotes: true, bank: "questions/ccar-p.json",
      guide: "https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946420/Claude_Certified_Architect_-_Professional_Exam_Guide_Updated_Dec_7.pdf",
      domains: {
        1: { n: "Solution Design and Architecture", w: 18 },
        2: { n: "Claude Models, Prompting, and Context Engineering", w: 13 },
        3: { n: "Integration", w: 21 },
        4: { n: "Evaluation, Testing, and Optimization", w: 17 },
        5: { n: "Governance, Safety, and Risk Management", w: 16 },
        6: { n: "Stakeholder Communication and Lifecycle Management", w: 7 },
        7: { n: "Developer Productivity and Operational Enablement", w: 8 },
      },
      objectives: objs(
        obj(1, ["Delegating work between Claude and humans", "Evaluating an end-to-end architecture", "Choosing the architectural pattern", "Orchestrator and subagent decomposition", "Value-based architectural decisions", "Deployment surface and agent runtime"]),
        obj(2, ["Model tier selection", "System prompt diagnosis and revision", "Prompting technique selection", "Context composition and token economics", "Cache breakpoints and reusable packaging", "Reasoning effort and context lifecycle"]),
        obj(3, ["Least-privilege tool configuration", "Authentication and authorization posture", "Relieving the binding performance constraint", "Instrumentation and monitoring gaps", "Retrieval architecture selection", "Connection mechanism: MCP, API or handoff", "Progressive discovery vs loading everything", "Production reliability controls"]),
        obj(4, ["Evaluation coverage gaps", "Deriving evaluations from business processes", "LLM-as-judge design and bias", "Experimental design for configuration comparison", "Root-cause isolation from logs and traces", "Cost and latency optimization", "Model version migration"]),
        obj(5, ["Guardrail placement", "Prompt injection surface and controls", "Risk assessment and ranking", "Human-in-the-loop checkpoints", "Architectural controls for compliance", "Bias source identification and mitigation"]),
        obj(6, ["Unsupportable commitments in requirements and SLAs", "Architecture decision records", "Operational handoff completeness"]),
        obj(7, ["Packaging and distributing Claude Code workflows", "Agent SDK and Claude Code configuration", "Accountability for AI-generated code"]),
      ),
    },
    {
      id: "ccdv-f", code: "CCDV-F", name: "Developer – Foundations", level: "Foundations", track: "Developer",
      blurb: "Build and ship Claude-powered apps: Messages API, Agent SDK, Claude Code, tools and MCP, prompts, evals and security.",
      items: 70, scored: 60, minutes: 120, pass: 720, fullLen: 70, secsPerQ: 7200 / 70, guideSamples: 3,
      hasReport: true, hasNotes: true, bank: "questions/ccdv-f.json",
      guide: "https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946771/Claude_Certified_Developer_-_Foundations_Exam_Guide_Updated_Dec_7.pdf",
      domains: {
        1: { n: "Agents and Workflows", w: 17 },
        2: { n: "Applications and Integration", w: 20 },
        3: { n: "Claude Code", w: 8 },
        4: { n: "Eval, Testing, and Debugging", w: 10 },
        5: { n: "Model Selection and Optimization", w: 12 },
        6: { n: "Prompt and Context Engineering", w: 15 },
        7: { n: "Security and Safety", w: 8 },
        8: { n: "Tools and MCP", w: 10 },
      },
      objectives: objs(
        obj(1, ["Architecture and runtime selection", "Agent SDK construction and hooks", "Agent pattern diagnosis"]),
        obj(2, ["Messages API mechanics", "Application boundary and surface behaviour", "Configuration and SDLC integration", "Integration resilience"]),
        obj(3, ["Claude Code operation", "Claude Code customization and extension"]),
        obj(4, ["Evaluation design", "Failure-mode diagnosis"]),
        obj(5, ["Generation mechanics and model options", "Model tier selection and release planning", "Cost diagnosis and optimization"]),
        obj(6, ["Context management for long-running sessions", "Prompt revision", "Structured output and defensive parsing", "Grounding and source citation"]),
        obj(7, ["Prompt injection and jailbreak defence", "Deterministic guardrails and least privilege", "API key and credential handling"]),
        obj(8, ["Tool design and response shaping", "MCP server development and integration", "Capability mechanism selection"]),
      ),
    },
    {
      id: "ccdv-p", code: "CCDV-P", name: "Developer – Professional", level: "Professional", track: "Developer",
      blurb: "Operate Claude systems at scale: observability, incident response, evaluation engineering, cost and latency, runtime security, and agent fleets.",
      items: 70, scored: 60, minutes: 120, pass: 720, fullLen: 70, secsPerQ: 7200 / 70, guideSamples: 3,
      hasReport: true, hasNotes: true, bank: "questions/ccdv-p.json",
      guide: "https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794947325/Claude_Certified_Developer-Professional_Exam_Guide.pdf",
      domains: {
        1: { n: "Advanced Agent Architecture and Orchestration", w: 17 },
        2: { n: "Production Integration, Reliability, and Knowledge Grounding", w: 20 },
        3: { n: "Observability and Production Monitoring", w: 12 },
        4: { n: "Advanced Debugging and Incident Response", w: 10 },
        5: { n: "Evaluation Engineering and Quality Assurance", w: 12 },
        6: { n: "Cost and Latency Optimization at Scale", w: 8 },
        7: { n: "Runtime Guardrails and Production Security", w: 11 },
        8: { n: "Agent Fleet Operations for Software Delivery", w: 10 },
      },
      objectives: objs(
        obj(1, ["Multi-agent orchestration", "Durable execution and state management", "Architecture selection at scale", "Context and memory architecture"]),
        obj(2, ["Reliability engineering for Claude services", "Scale and throughput management", "Production MCP and change management", "Retrieval and knowledge grounding at scale"]),
        obj(3, ["Telemetry and instrumentation", "Production monitoring and alerting", "Trace analysis at scale"]),
        obj(4, ["Complex failure diagnosis", "Incident response and learning loops"]),
        obj(5, ["Evaluation system design", "LLM-as-judge engineering", "Online quality measurement"]),
        obj(6, ["Cost architecture at scale", "Latency engineering"]),
        obj(7, ["Runtime guardrail systems", "Threat defence and adversarial testing", "Identity, secrets and audit at scale"]),
        obj(8, ["Parallel agent orchestration for engineering work", "Verification and AI code review operations", "Unattended and event-driven agent operations", "Organization-wide coding agent configuration"]),
      ),
    },
  ];

  const api = { EXAMS, byId: id => EXAMS.find(e => e.id === id) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CCAR_EXAMS = api;
})(typeof window !== "undefined" ? window : globalThis);
