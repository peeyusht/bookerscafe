// Shared by the HTML emails (the newsletter and the book engine's daily summary).
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const DISPLAY = "'Saira Condensed','Agency FB','Arial Narrow',Arial,sans-serif";
export const SANS = 'Arial,Helvetica,sans-serif';
