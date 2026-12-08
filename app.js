var URL_CONECTOR =
  "https://script.google.com/macros/s/AKfycbzE6LMeltmlUO0uw0hPIpwHgrkizdcTxit9CkXWnLEyjgQCuVBWadqGRw0NRMg98EDPFQ/exec";

var datosVideos = [];

function cargarVideos() {
  var callback = "recibirVideos";
  var script = document.createElement("script");

  script.src =
    URL_CONECTOR + "?callback=" + callback + "&t=" + new Date().getTime();

  script.onerror = function () {
    document.getElementById("listado").innerHTML =
      "<p>No se pudo conectar con Google Drive.</p>";
  };

  document.body.appendChild(script);
}

function recibirVideos(respuesta) {
  if (!respuesta.correcto) {
    document.getElementById("listado").innerHTML =
      "<p>Error: " + respuesta.error + "</p>";
    return;
  }

  datosVideos = respuesta.categorias;

  document.getElementById("listado").innerHTML =
    "<p>Conexión con Google Drive establecida.</p>";
}

function mostrarCategoria(indice) {
  if (!datosVideos.length) {
    document.getElementById("listado").innerHTML =
      "<p>Esperá a que se carguen los videos.</p>";
    return;
  }

  var categoria = datosVideos[indice];
  var listado = document.getElementById("listado");

  var html = "<h2>" + categoria.categoria + "</h2>";

  if (categoria.videos.length === 0) {
    html += "<p>No hay videos en esta categoría.</p>";
  }

  for (var i = 0; i < categoria.videos.length; i++) {
    var video = categoria.videos[i];

    html +=
      '<div class="video-item" onclick="reproducirVideo(\'' +
      video.id +
      "', " +
      i +
      ", " +
      indice +
      ')">' +
      video.nombre +
      "</div>";
  }

  listado.innerHTML = html;

  document.getElementById("reproductor").style.display = "none";
}

function reproducirVideo(id, indiceVideo, indiceCategoria) {
  var video = datosVideos[indiceCategoria].videos[indiceVideo];

  var reproductor = document.getElementById("reproductor");
  var frame = document.getElementById("videoFrame");

  document.getElementById("tituloVideo").innerHTML = video.nombre;

  // Mostrar el reproductor sin oscurecimiento
  reproductor.style.display = "block";
  reproductor.style.opacity = "1";
  reproductor.style.background = "#000";

  // Cargar el video
  frame.src = "https://drive.google.com/file/d/" + id + "/preview";

  // Solicitar pantalla completa
  var solicitud =
    reproductor.requestFullscreen || reproductor.webkitRequestFullscreen;

  if (solicitud) {
    solicitud.call(reproductor);
  }
}

cargarVideos();
