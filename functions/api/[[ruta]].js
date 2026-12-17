// API de Tiska Joyas (Cloudflare Pages Functions + base de datos D1).
// Necesita en el proyecto de Pages:
//   - D1 con el nombre de variable DB
//   - Variable secreta ADMIN_CLAVE (contraseña del panel)

const ESTADOS = ["pendiente", "pagado", "enviado", "entregado", "cancelado"];
const ENTREGAS = ["retiro", "delivery", "interior"];
const PAGOS = ["yappy", "transferencia", "efectivo", "tarjeta"];
const SESION_DIAS = 30;

const INICIALES = [
  [1,"Collares",1,"Collar Corazón Queen Mom","Dije de corazón con circones y piedra lila, cadena fina dorada.",24.99,9,8,"img/queen-mom.jpg","Nuevo"],
  [2,"Collares",1,"Cadena Torzal + Dije Mom","Cadena torzal dorada y dije de corazón con la palabra Mom.",19.99,7,10,"img/cadena.jpg","Queen Mom"],
  [3,"Collares",1,"Dije Corazón Dorado","Corazón inflado de acabado espejo con cadena rolo.",16.99,6,6,"img/corazon.jpg",""],
  [4,"Pulseras",1,"Pulsera Mom Arcoíris","Balines dorados, letras con circones de colores y cordón rojo ajustable.",12.99,4,12,"img/pulsera-mom.jpg","Queen Mom"],
  [5,"Collares",0,"Cadena Trenzada","Cadena tipo espiga entrelazada con torzal. Se ve increíble sola o en capas.",14.99,5,9,"img/cadena-modelo.jpg","Tendencia"],
  [6,"Collares",0,"Collar Flor de Plata","Dije de flor en tono plata con cadena fina.",13.99,5,5,"img/flor-plata.jpg",""],
  [7,"Collares",0,"Collar Eslabones Brillantes","Caída en Y con eslabones dorados y microcircones.",17.99,6,4,"img/collar-gota.jpg",""],
  [8,"Collares",0,"Collar Burbujas Zafiro","Cinco piedras azul profundo en bisel dorado.",15.99,5,2,"img/collar-zafiro.jpg",""],
  [9,"Collares",0,"Set de Cadenas en Capas","Cubana, espiga y cadenas con cruz y corazón para combinar.",29.99,11,3,"img/set-cadenas.jpg","Set"],
  [10,"Pulseras",0,"Pulsera Tenis","Fila de circones brillantes con cierre de seguridad.",18.99,6,10,"img/pulsera-modelo.jpg","Favorito"],
  [11,"Pulseras",0,"Pulseras Tenis (varios estilos)","Modelos en plata, negro y doble brillo.",16.99,5,15,"img/pulseras-tenis.jpg",""],
  [12,"Aretes",0,"Aretes Perla con Lazo","Perla y lacito con microcircones.",9.99,3,14,"img/perlas.jpg",""],
  [13,"Aretes",0,"Aretes Corazón Brillante","Corazones dorados cubiertos de circones.",10.99,3.5,7,"img/aretes-corazon.jpg",""],
  [14,"Aretes",0,"Aretes Filigrana","Flores doradas de filigrana con perla, ojo de tigre o piedras de color.",8.99,3,20,"img/aretes-filigrana.jpg",""],
  [15,"Anillos",0,"Anillo Corazón Brillante","Corte corazón con halo de circones.",14.99,5,6,"img/anillo.jpg","Favorito"],
  [16,"Para él",0,"Pulsera Cubana de Acero","Eslabón cubano en acero con placa de circones.",19.99,7,5,"img/pulsera-cubana.jpg",""],
  [17,"Para él",0,"Dijes Cruz y Medalla","Cruz con circón y medalla con detalle de fibra de carbono.",15.99,5,4,"img/dijes-hombre.jpg",""],
  [18,"Para él",0,"Pulsera Pantera Dorada","Balines texturizados y pantera con ojos verdes, cordón ajustable.",13.99,4,8,"img/pulsera-leopardo.jpg",""],
  [19,"Relojes",0,"Invicta Pro Diver Dorado","Cronógrafo de acero, tono oro.",129,70,2,"img/invicta-dorado.jpg",""],
  [20,"Relojes",0,"Invicta Pro Diver Verde","Caja dorada con correa de silicona verde.",99,52,3,"img/invicta-verde.jpg",""],
  [21,"Relojes",0,"Technomarine Dorado","Esfera gris texturizada y brazalete dorado.",149,80,1,"img/technomarine.jpg",""],
  [22,"Relojes",0,"Invicta Rojo Translúcido","Caja tonneau translúcida con cronógrafo.",119,62,0,"img/invicta-rojo.jpg",""],
  [101,"Gift Card",0,"Gift Card $10","Tarjeta de regalo",10,0,null,"",""],
  [102,"Gift Card",0,"Gift Card $15","Tarjeta de regalo",15,0,null,"",""],
  [103,"Gift Card",0,"Gift Card $20","Tarjeta de regalo",20,0,null,"",""],
  [104,"Gift Card",0,"Gift Card $30","Tarjeta de regalo",30,0,null,"",""],
];

const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS productos (id INTEGER PRIMARY KEY AUTOINCREMENT, cat TEXT NOT NULL, col INTEGER NOT NULL DEFAULT 0,
     nombre TEXT NOT NULL, det TEXT NOT NULL DEFAULT '', precio REAL NOT NULL DEFAULT 0, costo REAL NOT NULL DEFAULT 0,
     stock INTEGER, img TEXT NOT NULL DEFAULT '', tag TEXT NOT NULL DEFAULT '', activo INTEGER NOT NULL DEFAULT 1, borrado INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS pedidos (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, canal TEXT NOT NULL,
     cliente TEXT NOT NULL, entrega TEXT NOT NULL, pago TEXT NOT NULL, nota TEXT NOT NULL DEFAULT '', items TEXT NOT NULL,
     sub REAL NOT NULL, pct INTEGER NOT NULL, descuento REAL NOT NULL, total REAL NOT NULL, estado TEXT NOT NULL, historial TEXT NOT NULL, ip TEXT)`,
  `CREATE TABLE IF NOT EXISTS movimientos (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, producto INTEGER NOT NULL,
     nombre TEXT NOT NULL, cambio INTEGER NOT NULL, queda INTEGER NOT NULL, motivo TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS solicitudes (id INTEGER PRIMARY KEY AUTOINCREMENT, fecha TEXT NOT NULL, nombre TEXT NOT NULL,
     telefono TEXT NOT NULL, lugar TEXT NOT NULL, interes TEXT NOT NULL, atendida INTEGER NOT NULL DEFAULT 0, ip TEXT)`,
  `CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sesiones (token TEXT PRIMARY KEY, expira INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS intentos (ip TEXT NOT NULL, tipo TEXT NOT NULL, fecha INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS imagenes (id TEXT PRIMARY KEY, tipo TEXT NOT NULL, datos BLOB NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS i_intentos ON intentos (ip, tipo, fecha)`,
  `CREATE INDEX IF NOT EXISTS i_pedidos_fecha ON pedidos (fecha)`,
];

let listo = false;
async function preparar(db) {
  if (listo) return;
  await db.batch(ESQUEMA.map(s => db.prepare(s)));
  const hay = await db.prepare("SELECT COUNT(*) AS n FROM productos").first();
  if (!hay.n) {
    const st = db.prepare("INSERT INTO productos (id,cat,col,nombre,det,precio,costo,stock,img,tag) VALUES (?,?,?,?,?,?,?,?,?,?)");
    await db.batch([
      ...INICIALES.map(p => st.bind(...p)),
      db.prepare("INSERT OR IGNORE INTO ajustes (clave, valor) VALUES ('stockBajo','3')"),
    ]);
    // Los pedidos empiezan en el #1001 (si la base no deja tocar el contador, empiezan en el #1)
    try {
      await db.prepare("INSERT INTO sqlite_sequence (name, seq) SELECT 'pedidos', 1000 WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'pedidos')").run();
    } catch (e) { /* sin contador personalizado */ }
  }
  listo = true;
}

/* ---------- utilidades ---------- */
const json = (datos, estado = 200, extra = {}) =>
  new Response(JSON.stringify(datos), { status: estado, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
const error = (msg, estado = 400) => json({ ok: false, error: msg }, estado);
const ahora = () => new Date().toISOString();
const r2 = n => Math.round(n * 100) / 100;
const texto = (v, max) => String(v ?? "").trim().slice(0, max);
const ipDe = req => req.headers.get("cf-connecting-ip") || "0.0.0.0";

function filaProducto(r, admin) {
  const p = { id: r.id, cat: r.cat, col: !!r.col, nombre: r.nombre, det: r.det, precio: r.precio, stock: r.stock,
    img: r.img, tag: r.tag, activo: !!r.activo, borrado: !!r.borrado };
  if (admin) p.costo = r.costo;
  return p;
}
function filaPedido(r) {
  return { id: r.id, fecha: r.fecha, canal: r.canal, cliente: JSON.parse(r.cliente), entrega: JSON.parse(r.entrega),
    pago: r.pago, nota: r.nota, items: JSON.parse(r.items), sub: r.sub, pct: r.pct, desc: r.descuento, total: r.total,
    estado: r.estado, historial: JSON.parse(r.historial) };
}

// 15% desde $10 y 20% desde $20 (las Gift Cards no cuentan para el descuento)
function calcular(items, porId) {
  let sub = 0, base = 0;
  for (const it of items) {
    const p = porId.get(it.id); if (!p) continue;
    const t = p.precio * it.cant; sub += t; if (p.cat !== "Gift Card") base += t;
  }
  const pct = base >= 20 ? 20 : base >= 10 ? 15 : 0;
  const desc = r2(base * pct / 100);
  return { sub: r2(sub), pct, desc, total: r2(sub - desc) };
}

async function limite(db, ip, tipo, max, minutos) {
  const desde = Date.now() - minutos * 60000;
  const r = await db.prepare("SELECT COUNT(*) AS n FROM intentos WHERE ip = ? AND tipo = ? AND fecha > ?").bind(ip, tipo, desde).first();
  return r.n >= max;
}
const anotar = (db, ip, tipo) => db.prepare("INSERT INTO intentos (ip, tipo, fecha) VALUES (?,?,?)").bind(ip, tipo, Date.now()).run();

function igual(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
function token() {
  const b = new Uint8Array(32); crypto.getRandomValues(b);
  return [...b].map(x => x.toString(16).padStart(2, "0")).join("");
}
function cookie(req, nombre) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + nombre + "=([a-f0-9]{64})"));
  return m ? m[1] : null;
}
async function esAdmin(req, db) {
  const t = cookie(req, "tiska_sesion"); if (!t) return false;
  const s = await db.prepare("SELECT expira FROM sesiones WHERE token = ?").bind(t).first();
  return !!s && s.expira > Date.now();
}

/* ---------- pedidos ---------- */
async function crearPedido(db, d, canal, ip) {
  const items = (Array.isArray(d.items) ? d.items : [])
    .map(it => ({ id: parseInt(it.id), cant: parseInt(it.cant) }))
    .filter(it => it.id > 0 && it.cant > 0 && it.cant <= 99).slice(0, 50);
  if (!items.length) return { ok: false, error: "La bolsa está vacía" };

  const ids = [...new Set(items.map(i => i.id))];
  const filas = await db.prepare(`SELECT * FROM productos WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all();
  const porId = new Map(filas.results.map(r => [r.id, r]));
  const faltan = [];
  for (const it of items) {
    const p = porId.get(it.id);
    if (!p || p.borrado || (!p.activo && canal === "web")) faltan.push("producto no disponible");
    else if (p.stock !== null && p.stock < it.cant) faltan.push(p.nombre);
  }
  if (faltan.length) return { ok: false, error: "Sin existencia suficiente: " + faltan.join(", ") };

  const cliente = { nombre: texto(d.cliente?.nombre, 80), telefono: texto(d.cliente?.telefono, 30) };
  const tipo = ENTREGAS.includes(d.entrega?.tipo) ? d.entrega.tipo : "retiro";
  const entrega = { tipo, direccion: tipo === "retiro" ? "" : texto(d.entrega?.direccion, 300) };
  const pago = PAGOS.includes(d.pago) ? d.pago : "yappy";
  if (canal === "web") {
    if (cliente.nombre.length < 3) return { ok: false, error: "Escribe tu nombre" };
    if (cliente.telefono.replace(/\D/g, "").length < 7) return { ok: false, error: "Escribe un celular válido" };
    if (tipo !== "retiro" && entrega.direccion.length < 8) return { ok: false, error: "Escribe la dirección de entrega" };
  }

  // Separar las piezas: solo descuenta si todavía hay existencia (evita vender dos veces la última pieza)
  const conStock = items.filter(it => porId.get(it.id).stock !== null);
  const res = conStock.length ? await db.batch(conStock.map(it =>
    db.prepare("UPDATE productos SET stock = stock - ? WHERE id = ? AND stock >= ?").bind(it.cant, it.id, it.cant))) : [];
  const fallo = res.some(r => r.meta.changes !== 1);
  if (fallo) {
    const devolver = conStock.filter((it, i) => res[i].meta.changes === 1);
    if (devolver.length) await db.batch(devolver.map(it => db.prepare("UPDATE productos SET stock = stock + ? WHERE id = ?").bind(it.cant, it.id)));
    return { ok: false, error: "Algunas piezas se acaban de agotar" };
  }

  const c = calcular(items, porId);
  const estado = canal === "tienda" ? "entregado" : "pendiente";
  const fecha = ahora();
  const lineas = items.map(it => { const p = porId.get(it.id); return { id: p.id, nombre: p.nombre, precio: p.precio, costo: p.costo || 0, cant: it.cant }; });
  const nuevo = await db.prepare(`INSERT INTO pedidos (fecha,canal,cliente,entrega,pago,nota,items,sub,pct,descuento,total,estado,historial,ip)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *`)
    .bind(fecha, canal, JSON.stringify(cliente), JSON.stringify(entrega), pago, texto(d.nota, 500), JSON.stringify(lineas),
      c.sub, c.pct, c.desc, c.total, estado, JSON.stringify([{ fecha, estado }]), ip).first();

  const motivo = canal === "tienda" ? "Venta en tienda" : "Pedido web";
  const despues = conStock.length ? await db.prepare(`SELECT id, nombre, stock FROM productos WHERE id IN (${conStock.map(() => "?").join(",")})`)
    .bind(...conStock.map(i => i.id)).all() : { results: [] };
  const queda = new Map(despues.results.map(r => [r.id, r]));
  if (conStock.length) await db.batch(conStock.map(it => db.prepare(
    "INSERT INTO movimientos (fecha,producto,nombre,cambio,queda,motivo,ref) VALUES (?,?,?,?,?,?,?)")
    .bind(fecha, it.id, queda.get(it.id).nombre, -it.cant, queda.get(it.id).stock, motivo, "#" + nuevo.id)));

  return { ok: true, pedido: filaPedido(nuevo) };
}

async function cambiarEstado(db, id, estado) {
  if (!ESTADOS.includes(estado)) return { ok: false, error: "Estado no válido" };
  const r = await db.prepare("SELECT * FROM pedidos WHERE id = ?").bind(id).first();
  if (!r) return { ok: false, error: "No existe el pedido" };
  if (r.estado === estado) return { ok: true };
  if (r.estado === "cancelado") return { ok: false, error: "Un pedido cancelado no se puede reabrir" };
  const fecha = ahora();
  const historial = JSON.parse(r.historial); historial.push({ fecha, estado });
  const ops = [db.prepare("UPDATE pedidos SET estado = ?, historial = ? WHERE id = ?").bind(estado, JSON.stringify(historial), id)];
  if (estado === "cancelado") {
    for (const it of JSON.parse(r.items)) {
      ops.push(db.prepare("UPDATE productos SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL").bind(it.cant, it.id));
      ops.push(db.prepare(`INSERT INTO movimientos (fecha,producto,nombre,cambio,queda,motivo,ref)
        SELECT ?, id, nombre, ?, stock, 'Pedido cancelado', ? FROM productos WHERE id = ? AND stock IS NOT NULL`).bind(fecha, it.cant, "#" + id, it.id));
    }
  }
  await db.batch(ops);
  return { ok: true };
}

async function ajustarStock(db, id, cambio, motivo) {
  const p = await db.prepare("SELECT * FROM productos WHERE id = ?").bind(id).first();
  if (!p || p.stock === null) return { ok: false, error: "Producto sin inventario" };
  const nuevo = Math.max(0, p.stock + cambio), real = nuevo - p.stock;
  if (!real) return { ok: true };
  await db.batch([
    db.prepare("UPDATE productos SET stock = ? WHERE id = ?").bind(nuevo, id),
    db.prepare("INSERT INTO movimientos (fecha,producto,nombre,cambio,queda,motivo) VALUES (?,?,?,?,?,?)")
      .bind(ahora(), id, p.nombre, real, nuevo, texto(motivo, 120) || (real > 0 ? "Entrada de mercancía" : "Ajuste")),
  ]);
  return { ok: true };
}

async function guardarImagen(db, dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || "");
  if (!m) return null;
  const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
  if (bytes.length > 900000) throw new Error("La foto es muy pesada");
  const id = token().slice(0, 24);
  await db.prepare("INSERT INTO imagenes (id, tipo, datos) VALUES (?,?,?)").bind(id, m[1], bytes).run();
  return "/api/img/" + id;
}

async function guardarProducto(db, d) {
  const cats = ["Collares", "Pulseras", "Aretes", "Anillos", "Relojes", "Para él", "Gift Card"];
  let img;
  if (typeof d.img === "string" && d.img.startsWith("data:")) img = await guardarImagen(db, d.img);
  else if (typeof d.img === "string") img = texto(d.img, 300);

  const id = parseInt(d.id) || 0;
  const actual = id ? await db.prepare("SELECT * FROM productos WHERE id = ?").bind(id).first() : null;
  if (id && !actual) return { ok: false, error: "No existe el producto" };

  const v = {
    cat: d.cat !== undefined ? (cats.includes(d.cat) ? d.cat : "Collares") : actual?.cat ?? "Collares",
    col: d.col !== undefined ? (d.col ? 1 : 0) : actual?.col ?? 0,
    nombre: d.nombre !== undefined ? texto(d.nombre, 120) : actual?.nombre ?? "",
    det: d.det !== undefined ? texto(d.det, 600) : actual?.det ?? "",
    precio: d.precio !== undefined ? Math.max(0, r2(+d.precio || 0)) : actual?.precio ?? 0,
    costo: d.costo !== undefined ? Math.max(0, r2(+d.costo || 0)) : actual?.costo ?? 0,
    img: img !== undefined && img !== null ? img : actual?.img ?? "",
    tag: d.tag !== undefined ? texto(d.tag, 30) : actual?.tag ?? "",
    activo: d.activo !== undefined ? (d.activo ? 1 : 0) : actual?.activo ?? 1,
  };
  if (!v.nombre) return { ok: false, error: "Falta el nombre" };
  const stock = d.stock !== undefined ? Math.max(0, parseInt(d.stock) || 0) : undefined;
  const fecha = ahora();

  if (!actual) {
    const nuevo = await db.prepare(`INSERT INTO productos (cat,col,nombre,det,precio,costo,stock,img,tag,activo) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id`)
      .bind(v.cat, v.col, v.nombre, v.det, v.precio, v.costo, v.cat === "Gift Card" ? null : (stock || 0), v.img, v.tag, v.activo).first();
    if (stock) await db.prepare("INSERT INTO movimientos (fecha,producto,nombre,cambio,queda,motivo) VALUES (?,?,?,?,?,?)")
      .bind(fecha, nuevo.id, v.nombre, stock, stock, "Producto nuevo").run();
    return { ok: true, id: nuevo.id };
  }
  const ops = [db.prepare("UPDATE productos SET cat=?,col=?,nombre=?,det=?,precio=?,costo=?,img=?,tag=?,activo=? WHERE id=?")
    .bind(v.cat, v.col, v.nombre, v.det, v.precio, v.costo, v.img, v.tag, v.activo, id)];
  if (stock !== undefined && actual.stock !== null && stock !== actual.stock) {
    ops.push(db.prepare("UPDATE productos SET stock = ? WHERE id = ?").bind(stock, id));
    ops.push(db.prepare("INSERT INTO movimientos (fecha,producto,nombre,cambio,queda,motivo) VALUES (?,?,?,?,?,?)")
      .bind(fecha, id, v.nombre, stock - actual.stock, stock, "Conteo / corrección"));
  }
  await db.batch(ops);
  return { ok: true, id };
}

async function ajustesDe(db) {
  const r = await db.prepare("SELECT clave, valor FROM ajustes").all();
  const a = Object.fromEntries(r.results.map(x => [x.clave, x.valor]));
  return { stockBajo: parseInt(a.stockBajo ?? "3") };
}

async function datosAdmin(db) {
  const [p, ped, mov, sol] = await db.batch([
    db.prepare("SELECT * FROM productos ORDER BY id"),
    db.prepare("SELECT * FROM pedidos ORDER BY id DESC LIMIT 2000"),
    db.prepare("SELECT * FROM movimientos ORDER BY id DESC LIMIT 1500"),
    db.prepare("SELECT * FROM solicitudes ORDER BY id DESC LIMIT 500"),
  ]);
  return {
    ok: true,
    productos: p.results.map(r => filaProducto(r, true)),
    pedidos: ped.results.map(filaPedido),
    movimientos: mov.results.map(m => ({ fecha: m.fecha, id: m.producto, nombre: m.nombre, cambio: m.cambio, queda: m.queda, motivo: m.motivo, ref: m.ref })),
    solicitudes: sol.results.map(s => ({ id: s.id, fecha: s.fecha, nombre: s.nombre, telefono: s.telefono, lugar: s.lugar, interes: s.interes, atendida: !!s.atendida })),
    ajustes: await ajustesDe(db),
  };
}

/* ---------- rutas ---------- */
export async function onRequest({ request, env, params }) {
  const db = env.DB;
  if (!db) return error("Falta conectar la base de datos (DB) en Cloudflare Pages", 500);
  await preparar(db);

  const ruta = "/" + (params.ruta || []).join("/");
  const metodo = request.method;
  const ip = ipDe(request);
  const cuerpo = async () => { try { return await request.json(); } catch { return {}; } };

  // Fotos subidas desde el panel
  if (metodo === "GET" && ruta.startsWith("/img/")) {
    const r = await db.prepare("SELECT tipo, datos FROM imagenes WHERE id = ?").bind(ruta.slice(5)).first();
    if (!r) return new Response("No encontrada", { status: 404 });
    return new Response(new Uint8Array(r.datos), { headers: { "content-type": r.tipo, "cache-control": "public, max-age=31536000, immutable" } });
  }

  // ---- tienda pública ----
  if (metodo === "GET" && ruta === "/tienda") {
    const r = await db.prepare("SELECT * FROM productos WHERE activo = 1 AND borrado = 0 ORDER BY id").all();
    return json({ ok: true, productos: r.results.map(x => filaProducto(x, false)), ajustes: await ajustesDe(db) },
      200, { "cache-control": "public, max-age=15" });
  }
  if (metodo === "POST" && ruta === "/pedidos") {
    if (await limite(db, ip, "pedido", 6, 30)) return error("Hiciste muchos pedidos seguidos. Escríbenos por WhatsApp.", 429);
    const r = await crearPedido(db, await cuerpo(), "web", ip);
    if (r.ok) await anotar(db, ip, "pedido");
    const pub = r.ok ? { ...r.pedido, items: r.pedido.items.map(({ costo, ...it }) => it) } : undefined;
    return json(r.ok ? { ok: true, pedido: pub } : r, r.ok ? 200 : 409);
  }
  if (metodo === "POST" && ruta === "/solicitudes") {
    if (await limite(db, ip, "solicitud", 5, 60)) return error("Ya recibimos tu solicitud. Te contactaremos pronto.", 429);
    const d = await cuerpo();
    const s = { nombre: texto(d.nombre, 80), telefono: texto(d.telefono, 30), lugar: texto(d.lugar, 80), interes: texto(d.interes, 60) };
    if (s.nombre.length < 2 || s.telefono.replace(/\D/g, "").length < 7) return error("Escribe tu nombre y celular");
    await db.prepare("INSERT INTO solicitudes (fecha,nombre,telefono,lugar,interes,ip) VALUES (?,?,?,?,?,?)").bind(ahora(), s.nombre, s.telefono, s.lugar, s.interes, ip).run();
    await anotar(db, ip, "solicitud");
    return json({ ok: true });
  }

  // ---- acceso del personal ----
  if (metodo === "POST" && ruta === "/entrar") {
    if (!env.ADMIN_CLAVE) return error("Falta configurar la contraseña del panel (ADMIN_CLAVE) en Cloudflare", 500);
    if (await limite(db, ip, "login", 8, 15)) return error("Demasiados intentos. Espera 15 minutos.", 429);
    const { clave } = await cuerpo();
    if (!igual(String(clave || ""), env.ADMIN_CLAVE)) { await anotar(db, ip, "login"); return error("Contraseña incorrecta", 401); }
    const t = token();
    await db.batch([
      db.prepare("INSERT INTO sesiones (token, expira) VALUES (?,?)").bind(t, Date.now() + SESION_DIAS * 864e5),
      db.prepare("DELETE FROM sesiones WHERE expira < ?").bind(Date.now()),
      db.prepare("DELETE FROM intentos WHERE fecha < ?").bind(Date.now() - 864e5),
    ]);
    return json({ ok: true }, 200, { "set-cookie": `tiska_sesion=${t}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESION_DIAS * 86400}` });
  }
  if (metodo === "POST" && ruta === "/salir") {
    const t = cookie(request, "tiska_sesion");
    if (t) await db.prepare("DELETE FROM sesiones WHERE token = ?").bind(t).run();
    return json({ ok: true }, 200, { "set-cookie": "tiska_sesion=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0" });
  }

  // ---- panel (requiere sesión) ----
  if (ruta.startsWith("/admin/")) {
    if (!(await esAdmin(request, db))) return error("Inicia sesión", 401);
    const a = ruta.slice(7);
    if (metodo === "GET" && a === "datos") return json(await datosAdmin(db));
    if (metodo !== "POST") return error("Ruta no encontrada", 404);
    const d = await cuerpo();
    let r;
    if (a === "venta") r = await crearPedido(db, d, "tienda", ip);
    else if (a === "estado") r = await cambiarEstado(db, parseInt(d.id), d.estado);
    else if (a === "stock") r = await ajustarStock(db, parseInt(d.id), parseInt(d.cambio) || 0, d.motivo);
    else if (a === "producto") { try { r = await guardarProducto(db, d); } catch (e) { r = { ok: false, error: e.message }; } }
    else if (a === "borrar") { await db.prepare("UPDATE productos SET activo = 0, borrado = 1 WHERE id = ?").bind(parseInt(d.id)).run(); r = { ok: true }; }
    else if (a === "solicitud") { await db.prepare("UPDATE solicitudes SET atendida = ? WHERE id = ?").bind(d.atendida ? 1 : 0, parseInt(d.id)).run(); r = { ok: true }; }
    else if (a === "ajustes") { await db.prepare("INSERT OR REPLACE INTO ajustes (clave, valor) VALUES ('stockBajo', ?)").bind(String(Math.max(0, parseInt(d.stockBajo) || 0))).run(); r = { ok: true }; }
    else return error("Ruta no encontrada", 404);
    if (!r.ok) return json(r, 409);
    return json({ ...(await datosAdmin(db)), resultado: r });
  }

  return error("Ruta no encontrada", 404);
}
