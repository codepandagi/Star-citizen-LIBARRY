const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function tile(ship) {
  const initials = (ship?.name || ship?.zh || '—').split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const src = ship?.thumbnail;
  return '<span class="ccu-art-tile"><span>' + escape(initials) + '</span>' +
    (src ? '<img alt="" loading="lazy" decoding="async" src="' + escape(src) + '">' : '') + '</span>';
}

// The adjacent ship name or route supplies the accessible label.
export function shipArt(ship) {
  return '<span aria-hidden="true" class="ccu-catalog-art">' + tile(ship) + '</span>';
}

export function upgradeArt(from,to) {
  return '<span aria-hidden="true" class="ccu-catalog-art is-pair">' + tile(from) + tile(to) + '</span>';
}
