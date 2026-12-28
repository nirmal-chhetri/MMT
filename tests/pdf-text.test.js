const test = require('node:test');
const assert = require('node:assert/strict');

test('extractive PDF summary preserves page references and skips repeated lines', async()=>{
  const {summarize}=await import('../scripts/pdf/summary.mjs');
  assert.equal(summarize(['','Good morning. Good morning.','One more line!'],[0,4,7]),
    'Page 5  Good morning.\n\nPage 8  One more line!');
  assert.throws(()=>summarize(['  '],[1]));
  const lines=Array.from({length:50},(_,i)=>'A unique example '+i+'.');
  assert.equal(summarize([lines.join(' ')],[0]).split('\n\n').length,8);
});

test('RTF text handles escapes, ignores objects and rejects binary payloads', async()=>{
  const {richText}=await import('../scripts/pdf/plain.mjs');
  assert.equal(richText(Buffer.from("{\\rtf1\\ansi{\\fonttbl Hidden}{\\*\\ignored Hidden}Caf\\'e9\\par \\u233? \\{x\\}}")),'Café\né {x}');
  assert.throws(()=>richText(Buffer.from('{\\rtf1\\bin6 abcdef}')));
  assert.throws(()=>richText(Buffer.from('{\\rtf1 Hi')));
});

test('EML prefers plain text and omits attachments and unrelated headers',async()=>{
  const {mailText}=await import('../scripts/pdf/plain.mjs');
  const mail=[
    'Subject: =?utf-8?Q?Test_message?=', 'X-Internal: private', 'Content-Type: multipart/mixed; boundary=abc','',
    '--abc','Content-Type: text/plain','Content-Disposition: attachment','','secret',
    '--abc','Content-Type: text/html','','<b>Hidden</b>',
    '--abc','Content-Type: text/plain','Content-Transfer-Encoding: quoted-printable','','One=20two','--abc--'
  ].join('\r\n');
  assert.equal(mailText(Buffer.from(mail),()=>''),'Subject: Test message\n\nOne two');
  assert.throws(()=>mailText(Buffer.from('Invalid'),()=>''));
  assert.match(mailText(Buffer.from('Content-Transfer-Encoding: base64\n\nSGVsbG8='),()=>''),/Hello/);
});
