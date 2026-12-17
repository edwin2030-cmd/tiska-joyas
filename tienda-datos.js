/* Tiska · datos de la tienda.
   Los productos, pedidos, inventario y solicitudes viven en la base de datos de
   Cloudflare (D1) a través de /api. Así los pedidos de las clientas llegan al
   panel desde cualquier celular. */
const TISKA = (() => {
  const WA = "50766390200";
  const ESTADOS = ["pendiente","pagado","enviado","entregado","cancelado"];
  const ENTREGAS = {retiro:"Retiro en Colón 2000", delivery:"Delivery en Colón", interior:"Envío al interior"};
  const PAGOS = {yappy:"Yappy", transferencia:"Transferencia bancaria", efectivo:"Efectivo", tarjeta:"Tarjeta (en tienda)"};

  let db = {productos:[], pedidos:[], movimientos:[], solicitudes:[], ajustes:{stockBajo:3}};
  let cargado = false, modoAdmin = false;
  const oyentes = [];
  const avisar = () => oyentes.forEach(f => { try{ f(); }catch(e){ console.error(e); } });

  async function api(ruta, datos){
    const op = datos === undefined ? {credentials:"same-origin"} :
      {method:"POST", credentials:"same-origin", headers:{"content-type":"application/json"}, body:JSON.stringify(datos)};
    let r;
    try{ r = await fetch("/api" + ruta, op); }
    catch(e){ return {ok:false, error:"Sin conexión. Revisa tu internet e intenta de nuevo.", estado:0}; }
    let j = {}; try{ j = await r.json(); }catch(e){}
    if(!r.ok && j.ok === undefined) j = {ok:false, error:"Error del servidor ("+r.status+")"};
    j.estado = r.status;
    return j;
  }
  function aplicar(j){
    if(!j || !j.productos) return;
    db.productos = j.productos; db.ajustes = j.ajustes || db.ajustes;
    if(j.pedidos) db.pedidos = j.pedidos;
    if(j.movimientos) db.movimientos = j.movimientos;
    if(j.solicitudes) db.solicitudes = j.solicitudes;
    cargado = true; avisar();
  }

  // Tienda pública: catálogo y existencias
  async function cargarTienda(){ const j = await api("/tienda"); if(j.ok) aplicar(j); return j; }
  // Panel: todo (requiere sesión)
  async function cargarAdmin(){ modoAdmin = true; const j = await api("/admin/datos"); if(j.ok) aplicar(j); return j; }
  const recargar = () => modoAdmin ? cargarAdmin() : cargarTienda();
  async function cambio(ruta, datos){ const j = await api(ruta, datos); if(j.ok) aplicar(j); return j; }

  const r2 = n => Math.round(n * 100) / 100;
  const producto = id => db.productos.find(p => p.id == id);
  const esGift = p => p && p.cat === "Gift Card";
  const disponible = p => !p ? 0 : p.stock === null ? Infinity : Math.max(0, p.stock);

  // Descuento de Tiska: 15% desde $10 y 20% desde $20 (no aplica a Gift Cards). El servidor calcula el total final.
  function calcular(items){
    let sub = 0, base = 0;
    items.forEach(it => { const p = producto(it.id); if(!p) return; const t = p.precio * it.cant; sub += t; if(!esGift(p)) base += t; });
    const pct = base >= 20 ? 20 : base >= 10 ? 15 : 0;
    const desc = r2(base * pct / 100);
    return {sub:r2(sub), base:r2(base), pct, desc, total:r2(sub - desc), n:items.reduce((a,b)=>a+b.cant,0)};
  }

  async function crearPedido({items, cliente={}, entrega={tipo:"retiro"}, pago="yappy", nota="", canal="web"}){
    const datos = {items, cliente, entrega, pago, nota};
    if(canal === "tienda"){ const j = await cambio("/admin/venta", datos); return j.ok ? {ok:true, pedido:j.resultado.pedido} : j; }
    const j = await api("/pedidos", datos);
    cargarTienda(); // existencias al día después de separar las piezas
    return j;
  }

  const cambiarEstado = (id, estado) => cambio("/admin/estado", {id, estado});
  const ajustarStock = (id, cambio_, motivo) => cambio("/admin/stock", {id, cambio:cambio_, motivo});
  const guardarProducto = datos => cambio("/admin/producto", datos);
  const borrarProducto = id => cambio("/admin/borrar", {id});
  const marcarSolicitud = (id, atendida) => cambio("/admin/solicitud", {id, atendida});
  const guardarAjustes = a => cambio("/admin/ajustes", a);
  const solicitud = datos => api("/solicitudes", datos);
  const entrar = clave => api("/entrar", {clave});
  const salir = () => api("/salir", {});

  const ventasValidas = () => db.pedidos.filter(p => p.estado !== "cancelado" && p.estado !== "pendiente");
  function linkWA(texto){ return "https://wa.me/" + WA + "?text=" + encodeURIComponent(texto); }

  return {
    get db(){ return db; }, get cargado(){ return cargado; },
    ESTADOS, ENTREGAS, PAGOS,
    producto, esGift, disponible, calcular, crearPedido, cambiarEstado, ajustarStock,
    guardarProducto, borrarProducto, solicitud, marcarSolicitud, guardarAjustes, ventasValidas, linkWA,
    cargarTienda, cargarAdmin, recargar, entrar, salir,
    productosTienda: () => db.productos.filter(p => p.activo && !p.borrado && !esGift(p)),
    alCambiar: f => oyentes.push(f),
  };
})();
