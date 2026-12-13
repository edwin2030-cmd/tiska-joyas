/* Tiska · datos de la tienda (productos, inventario, pedidos y ventas).
   MODO DEMOSTRACIÓN: todo se guarda en este navegador (localStorage).
   Para usarlo de verdad hay que conectar estas mismas funciones a una base
   de datos en línea (Cloudflare D1 o Supabase) y así los pedidos de las
   clientas llegan al panel de Tiska desde cualquier celular. */
const TISKA = (() => {
  const KEY = "tiska-db-v1";
  const WA = "50766390200";

  // PRECIOS Y EXISTENCIAS DE EJEMPLO: se cambian desde el panel (admin.html)
  const INICIALES = [
    {id:1, cat:"Collares", col:true, nombre:"Collar Corazón Queen Mom", det:"Dije de corazón con circones y piedra lila, cadena fina dorada.", precio:24.99, costo:9, stock:8, img:"img/queen-mom.jpg", tag:"Nuevo"},
    {id:2, cat:"Collares", col:true, nombre:"Cadena Torzal + Dije Mom", det:"Cadena torzal dorada y dije de corazón con la palabra Mom.", precio:19.99, costo:7, stock:10, img:"img/cadena.jpg", tag:"Queen Mom"},
    {id:3, cat:"Collares", col:true, nombre:"Dije Corazón Dorado", det:"Corazón inflado de acabado espejo con cadena rolo.", precio:16.99, costo:6, stock:6, img:"img/corazon.jpg"},
    {id:4, cat:"Pulseras", col:true, nombre:"Pulsera Mom Arcoíris", det:"Balines dorados, letras con circones de colores y cordón rojo ajustable.", precio:12.99, costo:4, stock:12, img:"img/pulsera-mom.jpg", tag:"Queen Mom"},
    {id:5, cat:"Collares", nombre:"Cadena Trenzada", det:"Cadena tipo espiga entrelazada con torzal. Se ve increíble sola o en capas.", precio:14.99, costo:5, stock:9, img:"img/cadena-modelo.jpg", tag:"Tendencia"},
    {id:6, cat:"Collares", nombre:"Collar Flor de Plata", det:"Dije de flor en tono plata con cadena fina.", precio:13.99, costo:5, stock:5, img:"img/flor-plata.jpg"},
    {id:7, cat:"Collares", nombre:"Collar Eslabones Brillantes", det:"Caída en Y con eslabones dorados y microcircones.", precio:17.99, costo:6, stock:4, img:"img/collar-gota.jpg"},
    {id:8, cat:"Collares", nombre:"Collar Burbujas Zafiro", det:"Cinco piedras azul profundo en bisel dorado.", precio:15.99, costo:5, stock:2, img:"img/collar-zafiro.jpg"},
    {id:9, cat:"Collares", nombre:"Set de Cadenas en Capas", det:"Cubana, espiga y cadenas con cruz y corazón para combinar.", precio:29.99, costo:11, stock:3, img:"img/set-cadenas.jpg", tag:"Set"},
    {id:10, cat:"Pulseras", nombre:"Pulsera Tenis", det:"Fila de circones brillantes con cierre de seguridad.", precio:18.99, costo:6, stock:10, img:"img/pulsera-modelo.jpg", tag:"Favorito"},
    {id:11, cat:"Pulseras", nombre:"Pulseras Tenis (varios estilos)", det:"Modelos en plata, negro y doble brillo.", precio:16.99, costo:5, stock:15, img:"img/pulseras-tenis.jpg"},
    {id:12, cat:"Aretes", nombre:"Aretes Perla con Lazo", det:"Perla y lacito con microcircones.", precio:9.99, costo:3, stock:14, img:"img/perlas.jpg"},
    {id:13, cat:"Aretes", nombre:"Aretes Corazón Brillante", det:"Corazones dorados cubiertos de circones.", precio:10.99, costo:3.5, stock:7, img:"img/aretes-corazon.jpg"},
    {id:14, cat:"Aretes", nombre:"Aretes Filigrana", det:"Flores doradas de filigrana con perla, ojo de tigre o piedras de color.", precio:8.99, costo:3, stock:20, img:"img/aretes-filigrana.jpg"},
    {id:15, cat:"Anillos", nombre:"Anillo Corazón Brillante", det:"Corte corazón con halo de circones.", precio:14.99, costo:5, stock:6, img:"img/anillo.jpg", tag:"Favorito"},
    {id:16, cat:"Para él", nombre:"Pulsera Cubana de Acero", det:"Eslabón cubano en acero con placa de circones.", precio:19.99, costo:7, stock:5, img:"img/pulsera-cubana.jpg"},
    {id:17, cat:"Para él", nombre:"Dijes Cruz y Medalla", det:"Cruz con circón y medalla con detalle de fibra de carbono.", precio:15.99, costo:5, stock:4, img:"img/dijes-hombre.jpg"},
    {id:18, cat:"Para él", nombre:"Pulsera Pantera Dorada", det:"Balines texturizados y pantera con ojos verdes, cordón ajustable.", precio:13.99, costo:4, stock:8, img:"img/pulsera-leopardo.jpg"},
    {id:19, cat:"Relojes", nombre:"Invicta Pro Diver Dorado", det:"Cronógrafo de acero, tono oro.", precio:129, costo:70, stock:2, img:"img/invicta-dorado.jpg"},
    {id:20, cat:"Relojes", nombre:"Invicta Pro Diver Verde", det:"Caja dorada con correa de silicona verde.", precio:99, costo:52, stock:3, img:"img/invicta-verde.jpg"},
    {id:21, cat:"Relojes", nombre:"Technomarine Dorado", det:"Esfera gris texturizada y brazalete dorado.", precio:149, costo:80, stock:1, img:"img/technomarine.jpg"},
    {id:22, cat:"Relojes", nombre:"Invicta Rojo Translúcido", det:"Caja tonneau translúcida con cronógrafo.", precio:119, costo:62, stock:0, img:"img/invicta-rojo.jpg"},
    {id:101, cat:"Gift Card", nombre:"Gift Card $10", det:"Tarjeta de regalo", precio:10, costo:0, stock:null, img:""},
    {id:102, cat:"Gift Card", nombre:"Gift Card $15", det:"Tarjeta de regalo", precio:15, costo:0, stock:null, img:""},
    {id:103, cat:"Gift Card", nombre:"Gift Card $20", det:"Tarjeta de regalo", precio:20, costo:0, stock:null, img:""},
    {id:104, cat:"Gift Card", nombre:"Gift Card $30", det:"Tarjeta de regalo", precio:30, costo:0, stock:null, img:""},
  ];
  const ESTADOS = ["pendiente","pagado","enviado","entregado","cancelado"];
  const ENTREGAS = {retiro:"Retiro en Colón 2000", delivery:"Delivery en Colón", interior:"Envío al interior"};
  const PAGOS = {yappy:"Yappy", transferencia:"Transferencia bancaria", efectivo:"Efectivo", tarjeta:"Tarjeta (en tienda)"};

  function nuevo(){
    return {productos: INICIALES.map(p => ({activo:true, ...p})), pedidos:[], movimientos:[], solicitudes:[],
      ajustes:{stockBajo:3, pin:"1234"}, sigPedido:1001, sigProducto:200};
  }
  function cargar(){
    try{ const d = JSON.parse(localStorage.getItem(KEY)); if(d && Array.isArray(d.productos)) return d; }catch(e){}
    return nuevo();
  }
  let db = cargar();
  const oyentes = [];
  function guardar(){
    try{ localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch(e){ alertaEspacio(); return false; }
  }
  function alertaEspacio(){ console.warn("Sin espacio en el navegador: usa fotos más pequeñas."); }
  addEventListener("storage", e => { if(e.key === KEY){ db = cargar(); oyentes.forEach(f => f()); } });

  const ahora = () => new Date().toISOString();
  const r2 = n => Math.round(n * 100) / 100;
  const producto = id => db.productos.find(p => p.id == id);
  const esGift = p => p && p.cat === "Gift Card";
  const disponible = p => p.stock === null ? Infinity : Math.max(0, p.stock);

  function movimiento(p, cambio, motivo, ref){
    if(p.stock === null) return;
    db.movimientos.unshift({fecha:ahora(), id:p.id, nombre:p.nombre, cambio, queda:p.stock, motivo, ref:ref||""});
    if(db.movimientos.length > 1500) db.movimientos.length = 1500;
  }

  // Descuento de Tiska: 15% desde $10 y 20% desde $20 (no aplica a Gift Cards)
  function calcular(items){
    let sub = 0, base = 0;
    items.forEach(it => { const p = producto(it.id); if(!p) return; const t = p.precio * it.cant; sub += t; if(!esGift(p)) base += t; });
    const pct = base >= 20 ? 20 : base >= 10 ? 15 : 0;
    const desc = r2(base * pct / 100);
    return {sub:r2(sub), base:r2(base), pct, desc, total:r2(sub - desc), n:items.reduce((a,b)=>a+b.cant,0)};
  }

  // Crea un pedido (web) o una venta (tienda) y descuenta inventario
  function crearPedido({items, cliente={}, entrega={tipo:"retiro"}, pago="yappy", nota="", canal="web"}){
    const faltan = [];
    items.forEach(it => { const p = producto(it.id); if(!p || !p.activo && canal==="web") faltan.push(it.id); else if(disponible(p) < it.cant) faltan.push(p.nombre); });
    if(faltan.length) return {ok:false, error:"Sin existencia suficiente: " + faltan.join(", ")};
    const c = calcular(items);
    const ped = {
      id: db.sigPedido++, fecha: ahora(), canal, cliente, entrega, pago, nota,
      items: items.map(it => { const p = producto(it.id); return {id:p.id, nombre:p.nombre, precio:p.precio, costo:p.costo||0, cant:it.cant}; }),
      sub:c.sub, pct:c.pct, desc:c.desc, total:c.total,
      estado: canal === "tienda" ? "entregado" : "pendiente",
      historial:[{fecha:ahora(), estado: canal === "tienda" ? "entregado" : "pendiente"}]
    };
    ped.items.forEach(it => { const p = producto(it.id); if(p.stock !== null){ p.stock -= it.cant; movimiento(p, -it.cant, canal==="tienda"?"Venta en tienda":"Pedido web", "#"+ped.id); } });
    db.pedidos.unshift(ped);
    guardar();
    return {ok:true, pedido:ped};
  }

  function cambiarEstado(id, estado){
    const ped = db.pedidos.find(p => p.id == id);
    if(!ped || ped.estado === estado || !ESTADOS.includes(estado)) return false;
    if(ped.estado === "cancelado") return false; // un cancelado ya devolvió su inventario
    if(estado === "cancelado"){
      ped.items.forEach(it => { const p = producto(it.id); if(p && p.stock !== null){ p.stock += it.cant; movimiento(p, it.cant, "Pedido cancelado", "#"+ped.id); } });
    }
    ped.estado = estado; ped.historial.push({fecha:ahora(), estado});
    guardar(); return true;
  }

  function ajustarStock(id, cambio, motivo){
    const p = producto(id); if(!p || p.stock === null) return false;
    const nuevoStock = Math.max(0, p.stock + cambio);
    const real = nuevoStock - p.stock; if(!real) return false;
    p.stock = nuevoStock; movimiento(p, real, motivo || (real > 0 ? "Entrada de mercancía" : "Ajuste"));
    guardar(); return true;
  }

  function guardarProducto(datos){
    let p = datos.id ? producto(datos.id) : null;
    if(!p){
      p = {id: db.sigProducto++, activo:true, stock:0, costo:0, img:"", det:"", cat:"Collares", tag:""};
      db.productos.push(p);
      const inicial = +datos.stock || 0; delete datos.stock; Object.assign(p, datos, {id:p.id});
      if(inicial){ p.stock = inicial; movimiento(p, inicial, "Producto nuevo"); }
    } else {
      if(datos.stock !== undefined && p.stock !== null && +datos.stock !== p.stock){
        const cambio = +datos.stock - p.stock; p.stock = +datos.stock; movimiento(p, cambio, "Conteo / corrección");
      }
      delete datos.stock; Object.assign(p, datos, {id:p.id});
    }
    return guardar() ? p : null;
  }

  function borrarProducto(id){ const p = producto(id); if(!p) return; p.activo = false; p.borrado = true; guardar(); }

  function solicitud(datos){ db.solicitudes.unshift({fecha:ahora(), atendida:false, ...datos}); guardar(); }

  const ventasValidas = () => db.pedidos.filter(p => p.estado !== "cancelado" && p.estado !== "pendiente");

  function linkWA(texto){ return "https://wa.me/" + WA + "?text=" + encodeURIComponent(texto); }

  return {
    get db(){ return db; },
    ESTADOS, ENTREGAS, PAGOS,
    producto, esGift, disponible, calcular, crearPedido, cambiarEstado, ajustarStock,
    guardarProducto, borrarProducto, solicitud, ventasValidas, linkWA, guardar,
    productosTienda: () => db.productos.filter(p => p.activo && !p.borrado && !esGift(p)),
    alCambiar: f => oyentes.push(f),
    reiniciar(){ db = nuevo(); guardar(); },
  };
})();
