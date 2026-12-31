import {parts, prices, ratings} from './workshop.js';

// The shop is a side panel, so every new part is visible on the bicycle at once.
export function createShopUI(workshop, {bought, closed}) {
  const shop = document.getElementById('shop');
  const list = document.getElementById('parts');
  const rows = parts.map((part,i) => {
    const row = document.createElement('button');
    row.innerHTML = '<span class="part"><strong></strong><span class="tier"></span></span><span class="pips"></span><span class="rating"></span><span class="price"></span>';
    for (let n=0; n<prices.length; n++) row.querySelector('.pips').append(document.createElement('i'));
    row.querySelector('strong').textContent = part.name;
    row.title = part.effect+' ('+(i+1)+')';
    row.onclick = () => buy(i);
    list.append(row);
    return row;
  });
  function render() {
    const now = ratings(workshop.levels);
    document.getElementById('balance').textContent = workshop.coins;
    parts.forEach((part,i) => {
      const level = workshop.levels[part.id], cost = workshop.price(part.id);
      const row = rows[i], full = cost === undefined;
      row.querySelector('.tier').textContent = part.tiers[level];
      row.querySelectorAll('i').forEach((pip,n) => pip.classList.toggle('filled',n < level));
      const rating = row.querySelector('.rating');
      const {value,unit} = now[part.id];
      rating.textContent = value;
      if (!full) {
        const after = document.createElement('b');
        after.textContent = ratings({...workshop.levels,[part.id]:level+1})[part.id].value;
        rating.append(' → ',after);
      }
      rating.append(' '+unit);
      row.querySelector('.price').textContent = full ? 'Best' : cost;
      row.classList.toggle('full',full);
      row.setAttribute('aria-disabled',!workshop.canBuy(part.id));
    });
  }
  function buy(i) {
    const part = parts[i];
    if (shop.hidden || !part) return;
    if (!workshop.buy(part.id)) {
      rows[i].animate?.([{translate:'0'},{translate:'-5px'},{translate:'5px'},{translate:'0'}],180);
      return;
    }
    render();
    bought(part.id);
  }
  function close() {
    if (shop.hidden) return;
    shop.hidden = true;
    document.body.classList.remove('shopping');
    closed();
  }
  document.getElementById('leave-shop').onclick = close;
  return {
    buy, close,
    open() {
      render();
      shop.hidden = false;
      document.body.classList.add('shopping');
      rows[0].focus({preventScroll:true});
    },
    get isOpen() { return !shop.hidden }
  };
}
