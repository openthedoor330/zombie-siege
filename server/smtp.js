'use strict';
/* Gmail SMTP helper. Never log credentials or the raw app password. */
const nodemailer = require('nodemailer');

function smtpConfigured() {
  return !!(gmailUser() && gmailPass());
}
function gmailUser() {
  return String(process.env.GMAIL_USER || '').trim();
}
function gmailPass() {
  return String(process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
}

function mailBody(code) {
  const text = [
    '你好，',
    '',
    '你正在重置《梦幻萌宠大作战》的登录密码。验证码是：',
    '',
    '    ' + code,
    '',
    '请在 15 分钟内使用，且只能使用一次。',
    '',
    '如果这不是你本人的操作，请忽略这封邮件。你的账号不会有变化。',
    '',
    '——梦幻萌宠大作战',
    '（这是系统自动发送的邮件，请不要回复）'
  ].join('\n');
  const html = '<div style="font-family:PingFang SC,Hiragino Sans GB,Microsoft YaHei,sans-serif;color:#5b3f55;line-height:1.6;max-width:480px">' +
    '<p>你好，</p>' +
    '<p>你正在重置《梦幻萌宠大作战》的登录密码。验证码是：</p>' +
    '<p style="font-size:28px;font-weight:700;letter-spacing:6px;color:#c45a8c;text-align:center;margin:20px 0">' + code + '</p>' +
    '<p>请在 <strong>15 分钟</strong>内使用，且只能使用一次。</p>' +
    '<p>如果这不是你本人的操作，请忽略这封邮件。你的账号不会有变化。</p>' +
    '<p style="color:#8a657c">——梦幻萌宠大作战<br>（这是系统自动发送的邮件，请不要回复）</p>' +
    '</div>';
  return { text, html };
}

async function sendWith(port, secure, user, pass, to, code) {
  const { text, html } = mailBody(code);
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: port,
    secure: secure,
    requireTLS: !secure,
    auth: { user: user, pass: pass }
  });
  try {
    const info = await transporter.sendMail({
      from: '"梦幻萌宠大作战" <' + user + '>',
      to: to,
      subject: '《梦幻萌宠大作战》重置密码验证码',
      text: text,
      html: html
    });
    return {
      accepted: Array.isArray(info.accepted) && info.accepted.length > 0,
      messageId: info.messageId || '',
      response: String(info.response || ''),
      port: port
    };
  } finally {
    try { transporter.close(); } catch (e) {}
  }
}

async function sendResetCode(to, code) {
  const user = gmailUser();
  const pass = gmailPass();
  if (!user || !pass) {
    const err = new Error('smtp_unconfigured');
    err.code = 'smtp_unconfigured';
    throw err;
  }
  try {
    return await sendWith(465, true, user, pass, to, code);
  } catch (e) {
    console.error('smtp 465 failed:', e && (e.code || e.command || e.message) || 'error');
    return await sendWith(587, false, user, pass, to, code);
  }
}

module.exports = { sendResetCode, smtpConfigured, mailBody };
