export function numberToWords(num) {
  num = Math.floor(num);
  if (num === 0) return 'Zero';
  const a = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten',
    'Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const b = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  function c(n) {
    let s = '';
    if (n >= 100000) { s += c(Math.floor(n / 100000)) + ' Lakh '; n %= 100000; }
    if (n >= 1000)   { s += c(Math.floor(n / 1000))   + ' Thousand '; n %= 1000; }
    if (n >= 100)    { s += a[Math.floor(n / 100)]     + ' Hundred '; n %= 100; }
    if (n >= 20)     { s += b[Math.floor(n / 10)]      + ' ' + a[n % 10]; }
    else             { s += a[n]; }
    return s.trim();
  }
  return c(num);
}

export function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

export function statusColor(status) {
  return status === 'paid' ? '#2e7d32' : status === 'partial' ? '#e65100' : '#c62828';
}
