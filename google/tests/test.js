const assert = require('assert');
const { makeRuntime } = require('./harness');
const CODE = require('path').join(__dirname, '..', 'Code.gs');

const resume = {
  name: 'Friend Name', email: 'friend@gmail.com', phone: '+91 90000 00000', location: 'Bengaluru',
  links: [{ label: 'github.com/friend', url: 'https://github.com/friend' }], headline: 'Software Engineer · Java · Postgres',
  education: [{ school: 'DTU', degree: 'B.Tech', dates: '2022-2026' }],
  experience: [{ title: 'Software Engineer', company: 'Zingg AI', company_note: 'entity resolution', dates: 'June 2026 - Present',
                 stack: 'Java, Spark, PostgreSQL', bullets: ['Fixed three release blockers in the PostgreSQL engine.'] }],
  projects: [{ name: 'Order book', status: 'In progress', link: 'https://github.com/friend/ob', stack: 'Java 21',
               bullets: ['Replays 100M+ NASDAQ ITCH messages; property-tested against a reference engine.'] }],
  skills: [{ category: 'Languages', items: 'Java, Python, SQL' }], achievements: ['1900+ LeetCode rating.'], writing: []
};
const candidates = [
  { company: 'Already Co', website: 'https://already.co', contact_email: 'jobs@already.co', email_source_url: 'https://already.co/jobs' },
  { company: 'Guessy', website: 'https://guessy.io', contact_email: 'jobs@guessy.io', email_source_url: 'https://guessy.io/careers' },
  { company: 'Liar Labs', website: 'https://liarlabs.dev', contact_email: 'hiring@liarlabs.dev', email_source_url: 'https://liarlabs.dev/jobs', role: 'Backend Engineer' },
  { company: 'Streamly', website: 'https://streamly.dev', contact_email: 'careers@streamly.dev', email_source_url: 'https://jobs.ashbyhq.com/streamly',
    role: 'Backend Engineer', job_url: 'https://jobs.ashbyhq.com/streamly', why_fit: 'Postgres CDC in Java' },
  { company: 'Fintechy', website: 'https://fintechy.in', contact_email: 'careers@fintechy.in', email_source_url: 'https://fintechy.in/careers', role: 'SDE I' }
];
const pages = {
  'https://guessy.io/careers': '<p>Apply via our form</p>',
  'https://liarlabs.dev/jobs': '<a href="mailto:hiring@liarlabs.dev">hiring@liarlabs.dev</a>',
  'https://jobs.ashbyhq.com/streamly': '<p>Backend Engineer. Email careers&#64;streamly.dev</p>',
  'https://streamly.dev': '<h1>Streamly streams Postgres changes into warehouses with sub-second lag.</h1>',
  'https://fintechy.in/careers': '<p>Write to careers@fintechy.in. We process 2 million payments a day.</p>'
};
function draftFor(company) {
  let body = 'Hi ' + company + ' team,\n\nI read how ' + company + ' streams Postgres changes into warehouses, and that is exactly the kind ' +
    'of system I like working on. At Zingg AI I fixed three release blockers in our new PostgreSQL engine, and on the side I am building an ' +
    'order book that replays 100M+ NASDAQ ITCH messages, property-tested against a reference engine. I would love to talk about the role.' +
    '\n\nThanks,\nFriend Name\n+91 90000 00000';
  if (company === 'Liar Labs') body = body.replace('100M+', '500M+');
  return { subject: 'Backend Engineer: Postgres engine work', body, cv: JSON.parse(JSON.stringify(resume)) };
}

function aiRouter(provider, counters, failFind) {
  return (url, opts, response) => {
    if (pages[url] !== undefined) return response(200, pages[url]);
    if (/^https:\/\/(guessy|liarlabs|streamly|fintechy|already)/.test(url)) return response(404, '');
    const body = opts.payload ? JSON.parse(opts.payload) : {};
    const prompt = provider === 'gemini' ? body.contents[0].parts[0].text
      : provider === 'openai' ? body.input[0].content[0].text
      : body.messages[0].content[body.messages[0].content.length - 1].text;
    const search = !!body.tools;
    const hasPdf = JSON.stringify(body).includes('application/pdf');
    let answer;
    if (prompt.startsWith('Reply with exactly')) answer = 'OK';
    else if (hasPdf) { counters.resume++; answer = '```json\n' + JSON.stringify(resume) + '\n```'; }
    else if (search) {
      counters.find++;
      if (failFind) return response(500, '{"error":"server busy, key=SECRET123"}');
      counters.findPrompt = prompt;
      answer = JSON.stringify(candidates);
    } else { counters.write++; answer = JSON.stringify(draftFor(/COMPANY: (.+?) \(/.exec(prompt)[1])); }
    if (provider === 'gemini') {
      assert.strictEqual(opts.headers['x-goog-api-key'], 'KEY');
      if (search) assert.deepStrictEqual(body.tools, [{ google_search: {} }]);
      return response(200, JSON.stringify({ candidates: [{ content: { parts: [{ text: answer }] } }] }));
    }
    if (provider === 'openai') {
      assert.strictEqual(opts.headers.Authorization, 'Bearer KEY');
      if (search) assert.deepStrictEqual(body.tools, [{ type: 'web_search' }]);
      return response(200, JSON.stringify({ output: [{ type: 'web_search_call' }, { type: 'message', content: [{ type: 'output_text', text: answer }] }] }));
    }
    assert.strictEqual(opts.headers['x-api-key'], 'KEY');
    assert.strictEqual(opts.headers['anthropic-version'], '2023-06-01');
    return response(200, JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'server_tool_use' }, { type: 'text', text: answer }] }));
  };
}

function setup(provider, extra = {}) {
  const counters = { resume: 0, find: 0, write: 0 };
  const rt = makeRuntime({ code: CODE, route: aiRouter(provider, counters, extra.failFind) });
  const c = rt.ctx;
  const state = c.saveSettings({ name: 'Friend Name', reportTo: '', provider, aiKey: 'KEY', model: '', roles: 'Backend', locations: 'Remote',
                                 notes: '', perDay: '2', dailyLimit: '8', researchHour: '7', sendHour: '8', endHour: '19',
                                 reportTime: '19:30', enabled: true, autoSend: !!extra.autoSend });
  assert(!JSON.stringify(state).includes('KEY"') && state.hasKey, 'key must never be returned to the sidebar');
  return { rt, c, counters };
}
const at = (h, m = 0, day = 18) => new Date(Date.UTC(2026, 11, day, h - 5, m - 30));  // IST wall clock
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('parseJson handles fences, single-item lists and objects', () => {
  const { c } = setup('gemini');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c.parseJson('x ```json\n[{"a":1}]\n``` y'))), [{ a: 1 }]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c.parseJson('{"s":"x","cv":{"a":[1]}}'))), { s: 'x', cv: { a: [1] } });
});

for (const provider of ['gemini', 'openai', 'anthropic']) {
  test(provider + ': resume, research, safety checks, CV storage', () => {
    const { rt, c, counters } = setup(provider);
    assert.strictEqual(c.testAi(), 'OK');
    c.saveResume(Buffer.from('%PDF-1.4 resume').toString('base64'), 'resume.pdf');
    assert.strictEqual(c.readResume().name, 'Friend Name');
    c.addRow({ Company: 'Already Co', Email: 'jobs@already.co', Status: 'Sent', Sent: '2026-12-10 08:00' });
    const summary = c.researchStep(c.getSettings(), at(7, 0), Date.now(), true);
    assert.strictEqual(summary, 'Prepared 2 application(s), skipped 2.');
    const rows = c.readRows();
    const made = rows.filter(r => r.Status === 'Review').map(r => r.Company);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(made)), ['Streamly', 'Fintechy']);
    const log = rt.state.props.log;
    assert(log.includes('Guessy: email not found'), log);
    assert(log.includes('Liar Labs: rejected draft (invented numbers 500'), log);
    assert(rows.every(r => r.Status !== 'Review' || /drive\.google\.com\/file\/d\/file\d+\/view/.test(r.CV)), 'CV stored in Drive');
    assert.strictEqual(rows.find(r => r.Company === 'Streamly').Email, 'careers@streamly.dev');
    assert.strictEqual(counters.find, 1);
    assert(counters.findPrompt.includes('Already Co'), 'exclusion list should include existing rows');
    assert.strictEqual(c.researchStep(c.getSettings(), at(7, 15), Date.now(), true), 'Already ran today.');
    assert.strictEqual(counters.find, 1, 'only one paid search per day');
  });
}

test('pauses at the time limit and resumes next tick', () => {
  const { c, counters } = setup('gemini');
  c.writeResume(resume);
  const first = c.researchStep(c.getSettings(), at(7, 0), Date.now() - 5 * 60 * 1000);
  assert(/Paused/.test(first), first);
  assert.strictEqual(c.readRows().length, 0);
  const second = c.researchStep(c.getSettings(), at(7, 15), Date.now());
  assert.strictEqual(second, 'Prepared 2 application(s), skipped 3.');
  assert.strictEqual(counters.find, 1, 'resumed without searching again');
});

test('failing search is tried at most twice a day and the key is hidden', () => {
  const { rt, c, counters } = setup('gemini', { failFind: true });
  c.writeResume(resume);
  for (const minute of [0, 15, 30, 45]) {
    try { c.researchStep(c.getSettings(), at(7, minute), Date.now()); } catch (e) {
      assert(e.message.includes('HTTP 500') && !e.message.includes('SECRET123'), e.message);
    }
  }
  assert.strictEqual(counters.find, 2);
});

test('review mode: nothing is sent until Approved; then sent once with the CV', () => {
  const { rt, c } = setup('gemini');
  c.writeResume(resume);
  c.researchStep(c.getSettings(), at(7, 0), Date.now());
  assert.strictEqual(c.sendNext(c.getSettings(), at(8, 0), true), "Nothing approved to send. Set a row's Status to Approved.");
  const row = c.readRows().find(r => r.Company === 'Streamly');
  c.setCell(row._row, 'Status', 'Approved');
  assert.strictEqual(c.sendNext(c.getSettings(), at(8, 0)), 'Sent to Streamly.');
  const mail = rt.state.mails[0];
  assert.strictEqual(mail.to, 'careers@streamly.dev');
  assert.strictEqual(mail.opts.name, 'Friend Name');
  assert.strictEqual(mail.opts.attachments[0].getName(), 'Friend_Name_CV_Streamly.pdf');
  const after = c.readRows().find(r => r.Company === 'Streamly');
  assert.strictEqual(after.Status, 'Sent');
  assert.strictEqual(after.Sent, '2026-12-18 08:00');
  assert.strictEqual(after['Follow up'], '2026-12-25');
  assert.strictEqual(c.sendNext(c.getSettings(), at(8, 15)), '', 'Fintechy is still in Review');
});

test('auto-send, duplicates, daily limit, crash safety', () => {
  const { rt, c } = setup('gemini', { autoSend: true });
  c.writeResume(resume);
  c.researchStep(c.getSettings(), at(7, 0), Date.now());
  assert.strictEqual(c.sendNext(c.getSettings(), at(8, 0)), 'Sent to Streamly.');
  c.addRow({ Company: 'Streamly again', Email: 'careers@streamly.dev', Status: 'Ready', Subject: 's', 'Email body': 'b' });
  assert.strictEqual(c.sendNext(c.getSettings(), at(8, 15)), 'Sent to Fintechy.');
  assert.strictEqual(c.sendNext(c.getSettings(), at(8, 30)), 'Already emailed careers@streamly.dev');
  const limited = Object.assign(c.getSettings(), { dailyLimit: 2 });
  c.addRow({ Company: 'Later', Email: 'a@later.io', Status: 'Ready', Subject: 's', 'Email body': 'b' });
  assert.strictEqual(c.sendNext(limited, at(9, 0)), 'Daily limit reached (2).');
  const later = c.readRows().find(r => r.Company === 'Later');
  c.setCell(later._row, 'Status', 'Sending');
  c.sendNext(limited, at(9, 15));
  assert.strictEqual(c.readRows().find(r => r.Company === 'Later').Status, 'Check Sent folder');
  assert.strictEqual(rt.state.mails.length, 2);
});

test('tick: research at 07:00, send from 08:00, one report at 19:30', () => {
  const { rt, c } = setup('openai', { autoSend: true });
  c.writeResume(resume);
  const realDate = rt.ctx.Date;
  function tickAt(when) {
    vmDate(rt.ctx, when);
    c.tick();
  }
  tickAt(at(6, 45)); assert.strictEqual(c.readRows().length, 0);
  tickAt(at(7, 0)); assert.strictEqual(c.readRows().length, 2); assert.strictEqual(rt.state.mails.length, 0);
  tickAt(at(8, 0)); assert.strictEqual(rt.state.mails.length, 1);
  tickAt(at(8, 15)); assert.strictEqual(rt.state.mails.length, 2);
  tickAt(at(19, 30));
  tickAt(at(19, 45));
  const reports = rt.state.mails.filter(m => m.subject.startsWith('JobMail daily report'));
  assert.strictEqual(reports.length, 1);
  assert.strictEqual(reports[0].to, 'friend@gmail.com');
  assert(reports[0].opts.htmlBody.includes('<table') && reports[0].opts.htmlBody.includes('Streamly'));
  assert(reports[0].subject.includes('2 sent today, 2 total'), reports[0].subject);
  rt.ctx.Date = realDate;
});

test('CV HTML uses tables (no flexbox) and contains the facts', () => {
  const { c } = setup('gemini');
  const htmlOut = c.renderCvHtml(resume);
  assert(htmlOut.includes('Friend Name') && htmlOut.includes('100M+ NASDAQ') && !htmlOut.includes('flex'));
  assert(htmlOut.includes('<table'));
});

test('short setup form keeps schedule settings', () => {
  const { c } = setup('gemini');
  const before = JSON.parse(JSON.stringify(c.getSettings()));
  c.saveSettings({ provider: 'openai', aiKey: '', name: 'New Name', roles: 'Data', locations: 'Remote', enabled: false, autoSend: true });
  const after = JSON.parse(JSON.stringify(c.getSettings()));
  assert.strictEqual(after.name, 'New Name');
  assert.strictEqual(after.provider, 'openai');
  assert.strictEqual(after.perDay, before.perDay);
  assert.strictEqual(after.sendHour, before.sendHour);
  assert.strictEqual(after.reportTime, before.reportTime);
  assert.strictEqual(c.aiConfig().key, 'KEY', 'empty key field keeps the saved key');
});

function vmDate(ctx, fixed) {
  const Real = Date;
  ctx.Date = class extends Real {
    constructor(...args) { if (args.length) super(...args); else super(fixed.getTime()); }
    static now() { return Real.now(); }
  };
}
console.log(`\n${passed} tests passed`);
