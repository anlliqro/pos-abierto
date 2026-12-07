// POS Abierto - sin dependencias. Los datos se guardan en localStorage.
const $ = s => document.querySelector(s);
const money = n => '$' + n.toFixed(2);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let productos = load('pos.productos', [
  { id: 1, nombre: 'Café', precio: 35 }, { id: 2, nombre: 'Pan dulce', precio: 18 }, { id: 3, nombre: 'Agua', precio: 15 }]);
let ventas = load('pos.ventas', []);
let carrito = []; // {id, cantidad}

function totales() {
  const sub = carrito.reduce((s, c) => s + productos.find(p => p.id === c.id).precio * c.cantidad, 0);
  const imp = sub * (Number($('#iva').value) || 0) / 100;
  return { sub, imp, total: sub + imp };
}

function pintarCatalogo() {
  const q = $('#buscar').value.toLowerCase();
  const lista = productos.filter(p => p.nombre.toLowerCase().includes(q));
  $('#catalogo').innerHTML = lista.length ? '' : '<p class="vacio">Sin productos. Agrégalos en la pestaña Productos.</p>';
  lista.forEach(p => {
    const b = document.createElement('button'); b.className = 'prod';
    b.innerHTML = `${p.nombre}<b>${money(p.precio)}</b>`;
    b.onclick = () => { const c = carrito.find(x => x.id === p.id); c ? c.cantidad++ : carrito.push({ id: p.id, cantidad: 1 }); pintarTicket(); };
    $('#catalogo').append(b);
  });
}

function pintarTicket() {
  $('#carrito').innerHTML = carrito.length ? '' : '<li class="vacio">Toca un producto para agregarlo.</li>';
  carrito.forEach(c => {
    const p = productos.find(x => x.id === c.id), li = document.createElement('li');
    li.innerHTML = `<span>${c.cantidad} × ${p.nombre}</span><span class="q"><button aria-label="Quitar uno">−</button><button aria-label="Agregar uno">+</button></span>`;
    const [menos, mas] = li.querySelectorAll('button');
    menos.onclick = () => { c.cantidad--; carrito = carrito.filter(x => x.cantidad > 0); pintarTicket(); };
    mas.onclick = () => { c.cantidad++; pintarTicket(); };
    $('#carrito').append(li);
  });
  const t = totales();
  $('#sub').textContent = money(t.sub); $('#impuesto').textContent = money(t.imp); $('#total').textContent = money(t.total);
  const r = Number($('#recibido').value) || 0;
  $('#cambio').textContent = money(Math.max(0, r - t.total));
}

$('#iva').oninput = $('#recibido').oninput = pintarTicket;
$('#buscar').oninput = pintarCatalogo;
$('#vaciar').onclick = () => { carrito = []; pintarTicket(); };
$('#cobrar').onclick = () => {
  if (!carrito.length) return alert('El ticket está vacío.');
  const t = totales();
  if ((Number($('#recibido').value) || 0) < t.total && $('#recibido').value !== '') return alert('El monto recibido es menor al total.');
  ventas.push({ fecha: new Date().toISOString(), total: t.total, items: carrito.map(c => { const p = productos.find(x => x.id === c.id); return { nombre: p.nombre, precio: p.precio, cantidad: c.cantidad }; }) });
  save('pos.ventas', ventas); carrito = []; $('#recibido').value = ''; pintarTicket(); pintarReporte();
};

function pintarProductos() {
  $('#lista').innerHTML = '';
  productos.forEach(p => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${p.nombre} — ${money(p.precio)}</span><button>Eliminar</button>`;
    li.querySelector('button').onclick = () => { productos = productos.filter(x => x.id !== p.id); carrito = carrito.filter(c => c.id !== p.id); save('pos.productos', productos); todo(); };
    $('#lista').append(li);
  });
}
$('#agregar').onclick = () => {
  const nombre = $('#pn').value.trim(), precio = parseFloat($('#pp').value);
  if (!nombre || !(precio >= 0)) return alert('Escribe un nombre y un precio válido.');
  productos.push({ id: Date.now(), nombre, precio }); save('pos.productos', productos);
  $('#pn').value = $('#pp').value = ''; todo();
};

function pintarReporte() {
  const hoy = new Date().toDateString(), delDia = ventas.filter(v => new Date(v.fecha).toDateString() === hoy);
  $('#rn').textContent = delDia.length; $('#rt').textContent = money(delDia.reduce((s, v) => s + v.total, 0));
  $('#historial').innerHTML = '';
  [...ventas].reverse().slice(0, 50).forEach(v => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${new Date(v.fecha).toLocaleString()}</span><span>${money(v.total)}</span>`;
    $('#historial').append(li);
  });
}
$('#csv').onclick = () => {
  const filas = ['fecha,producto,precio,cantidad', ...ventas.flatMap(v => v.items.map(i => `${v.fecha},"${i.nombre.replace(/"/g, '""')}",${i.precio},${i.cantidad}`))];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([filas.join('\n')], { type: 'text/csv' }));
  a.download = 'ventas.csv'; a.click();
};

document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button,.tab').forEach(e => e.classList.remove('on'));
  b.classList.add('on'); $('#' + b.dataset.tab).classList.add('on');
});
function todo() { pintarCatalogo(); pintarTicket(); pintarProductos(); pintarReporte(); }
todo();
