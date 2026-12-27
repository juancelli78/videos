var URL_CONECTOR =
  "https://script.google.com/macros/s/AKfycbzE6LMeltmlUO0uw0hPIpwHgrkizdcTxit9CkXWnLEyjgQCuVBWadqGRw0NRMg98EDPFQ/exec";

var datosVideos = [];
var videoActual = null;
var videoBlobUrl = null;
var solicitudVideoActual = null;
var contadorJSONP = 0;

// ==========================================
// CARGAR LISTADO DE VIDEOS
// ==========================================

function cargarVideos() {
  var script = document.createElement("script");

  script.src = URL_CONECTOR + "?callback=recibirVideos&t=" + Date.now();

  script.onerror = function () {
    document.getElementById("listado").textContent =
      "No se pudo conectar con Google Drive.";
    script.remove();
  };

  script.onload = function () {
    script.remove();
  };

  document.body.appendChild(script);
}

function recibirVideos(respuesta) {
  if (!respuesta || !respuesta.correcto) {
    document.getElementById("listado").textContent =
      "Error al obtener los videos.";

    console.error("Error en listado:", respuesta);
    return;
  }

  datosVideos = respuesta.categorias || [];

  document.getElementById("listado").textContent =
    "Conexión con Google Drive establecida. Elegí una categoría.";
}

// ==========================================
// MOSTRAR CATEGORÍAS Y VIDEOS
// ==========================================

function mostrarCategoria(indice) {
  if (!datosVideos.length) {
    document.getElementById("listado").textContent =
      "Esperá a que se carguen los videos.";
    return;
  }

  var categoria = datosVideos[indice];

  if (!categoria) return;

  var listado = document.getElementById("listado");
  listado.innerHTML = "";

  var titulo = document.createElement("h2");
  titulo.textContent = categoria.categoria;
  listado.appendChild(titulo);

  if (!categoria.videos.length) {
    var mensaje = document.createElement("p");
    mensaje.textContent = "No hay videos en esta categoría.";
    listado.appendChild(mensaje);
    return;
  }

  categoria.videos.forEach(function (video, i) {
    var elemento = document.createElement("div");

    elemento.className = "video-item";
    elemento.textContent = video.nombre;
    elemento.setAttribute("role", "button");
    elemento.setAttribute("tabindex", "0");

    elemento.onclick = function () {
      reproducirVideo(indice, i);
    };

    elemento.onkeydown = function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        reproducirVideo(indice, i);
      }
    };

    listado.appendChild(elemento);
  });
}

// ==========================================
// SOLICITAR VIDEO A APPS SCRIPT
// ==========================================

function solicitarVideoBase64(id, alRecibir, alFallar) {
  cancelarSolicitudVideo();

  var callback = "__recibirVideo_" + Date.now() + "_" + ++contadorJSONP;

  var script = document.createElement("script");

  var solicitud = {
    callback: callback,
    script: script,
    temporizador: null
  };

  solicitudVideoActual = solicitud;

  function limpiar() {
    if (solicitud.temporizador) {
      clearTimeout(solicitud.temporizador);
      solicitud.temporizador = null;
    }

    script.onerror = null;
    script.onload = null;

    if (script.parentNode) {
      script.parentNode.removeChild(script);
    }

    try {
      delete window[callback];
    } catch (e) {
      window[callback] = undefined;
    }

    if (solicitudVideoActual === solicitud) {
      solicitudVideoActual = null;
    }
  }

  window[callback] = function (respuesta) {
    limpiar();

    console.log("Respuesta de Apps Script:", respuesta);

    if (!respuesta || respuesta.correcto !== true) {
      alFallar(
        respuesta && respuesta.error
          ? respuesta.error
          : "El servidor no pudo entregar el video."
      );
      return;
    }

    if (typeof respuesta.base64 !== "string" || respuesta.base64.length === 0) {
      alFallar(
        "Apps Script respondió, pero no entregó el contenido Base64. Revisá la respuesta del servidor en la consola."
      );
      return;
    }

    alRecibir(respuesta);
  };

  script.onerror = function () {
    limpiar();

    alFallar("Error de conexión al solicitar el video a Google Drive.");
  };

  solicitud.temporizador = setTimeout(function () {
    limpiar();

    alFallar("La descarga tardó más de 120 segundos. Intentá nuevamente.");
  }, 120000);

  script.src =
    URL_CONECTOR +
    "?callback=" +
    encodeURIComponent(callback) +
    "&videoId=" +
    encodeURIComponent(id) +
    "&t=" +
    Date.now();

  document.body.appendChild(script);
}

// ==========================================
// CANCELAR SOLICITUD PENDIENTE
// ==========================================

function cancelarSolicitudVideo() {
  if (!solicitudVideoActual) return;

  var solicitud = solicitudVideoActual;

  if (solicitud.temporizador) {
    clearTimeout(solicitud.temporizador);
  }

  try {
    delete window[solicitud.callback];
  } catch (e) {
    window[solicitud.callback] = undefined;
  }

  if (solicitud.script.parentNode) {
    solicitud.script.parentNode.removeChild(solicitud.script);
  }

  solicitudVideoActual = null;
}

// ==========================================
// CONVERTIR BASE64 A BLOB
// ==========================================

function base64ToBlob(base64, mimeType) {
  if (typeof base64 !== "string" || !base64.length) {
    throw new Error("El contenido Base64 está vacío.");
  }

  var partes = [];
  var tamanoBloque = 512 * 1024;

  for (var i = 0; i < base64.length; i += tamanoBloque) {
    var fragmento = base64.slice(i, i + tamanoBloque);
    var binario = atob(fragmento);
    var bytes = new Uint8Array(binario.length);

    for (var j = 0; j < binario.length; j++) {
      bytes[j] = binario.charCodeAt(j);
    }

    partes.push(bytes);
  }

  return new Blob(partes, {
    type: mimeType || "video/mp4"
  });
}

// ==========================================
// REPRODUCIR VIDEO
// ==========================================

function reproducirVideo(indiceCategoria, indiceVideo) {
  var item = datosVideos[indiceCategoria].videos[indiceVideo];

  var modal = document.getElementById("reproductor");
  var titulo = document.getElementById("tituloVideo");
  var aviso = document.getElementById("aviso");
  var video = document.getElementById("video");

  videoActual = video;

  cancelarSolicitudVideo();

  video.pause();
  video.removeAttribute("src");
  video.load();

  if (videoBlobUrl) {
    URL.revokeObjectURL(videoBlobUrl);
    videoBlobUrl = null;
  }

  titulo.textContent = item.nombre;
  aviso.textContent = "Solicitando video a Google Drive...";

  modal.hidden = false;

  solicitarVideoBase64(
    item.id,

    function (respuesta) {
      if (modal.hidden || videoActual !== video) return;

      try {
        aviso.textContent = "Procesando video...";

        var blob = base64ToBlob(respuesta.base64, respuesta.mimeType);

        videoBlobUrl = URL.createObjectURL(blob);

        video.src = videoBlobUrl;
        video.load();

        aviso.textContent = "Video listo. Iniciando reproducción...";

        var reproduccion = video.play();

        if (reproduccion && reproduccion.catch) {
          reproduccion.catch(function (error) {
            console.warn("Reproducción:", error);

            aviso.textContent = "Video cargado. Presioná reproducir.";
          });
        }
      } catch (error) {
        console.error("Error preparando video:", error);

        aviso.textContent = "No se pudo preparar el video: " + error.message;
      }
    },

    function (error) {
      if (modal.hidden) return;

      console.error("Error solicitando video:", error);

      aviso.textContent = "Error: " + error;
    }
  );
}

// ==========================================
// CERRAR REPRODUCTOR
// ==========================================

function cerrarReproductor() {
  var modal = document.getElementById("reproductor");
  var video = document.getElementById("video");

  cancelarSolicitudVideo();

  video.pause();
  video.removeAttribute("src");
  video.load();

  if (videoBlobUrl) {
    URL.revokeObjectURL(videoBlobUrl);
    videoBlobUrl = null;
  }

  videoActual = null;
  modal.hidden = true;
}

// ==========================================
// FORMATO DE TIEMPO
// ==========================================

function formatoTiempo(seg) {
  if (!isFinite(seg)) return "0:00";

  var m = Math.floor(seg / 60);
  var s = Math.floor(seg % 60);

  return m + ":" + String(s).padStart(2, "0");
}

// ==========================================
// CONFIGURACIÓN DE CONTROLES
// ==========================================

function inicializarReproductor() {
  var v = document.getElementById("video");
  var play = document.getElementById("playPause");
  var prog = document.getElementById("progreso");
  var mute = document.getElementById("mute");
  var vol = document.getElementById("volumen");

  play.onclick = function () {
    if (v.paused) {
      var resultado = v.play();

      if (resultado && resultado.catch) {
        resultado.catch(function () {});
      }
    } else {
      v.pause();
    }
  };

  v.onplay = function () {
    play.textContent = "Ⅱ";
  };

  v.onpause = function () {
    play.textContent = "▶";
  };

  v.ontimeupdate = function () {
    document.getElementById("tiempoActual").textContent = formatoTiempo(
      v.currentTime
    );

    if (v.duration && isFinite(v.duration)) {
      prog.value = (v.currentTime / v.duration) * 1000;
    }
  };

  v.onloadedmetadata = function () {
    document.getElementById("duracion").textContent = formatoTiempo(v.duration);
  };

  prog.oninput = function () {
    if (v.duration && isFinite(v.duration)) {
      v.currentTime = (prog.value / 1000) * v.duration;
    }
  };

  mute.onclick = function () {
    v.muted = !v.muted;
    mute.textContent = v.muted ? "🔇" : "🔊";
  };

  vol.oninput = function () {
    v.volume = Number(vol.value);
    v.muted = v.volume === 0;

    mute.textContent = v.muted ? "🔇" : "🔊";
  };

  document.getElementById("pantallaCompleta").onclick = function () {
    var panel = document.querySelector(".player-panel");

    if (panel.requestFullscreen) {
      panel.requestFullscreen();
    } else if (panel.webkitRequestFullscreen) {
      panel.webkitRequestFullscreen();
    }
  };

  v.onerror = function () {
    if (!document.getElementById("reproductor").hidden) {
      document.getElementById("aviso").textContent =
        "El navegador no pudo reproducir este formato de video.";
    }
  };

  document
    .getElementById("reproductor")
    .addEventListener("click", function (e) {
      if (e.target === this) {
        cerrarReproductor();
      }
    });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !document.getElementById("reproductor").hidden) {
      cerrarReproductor();
    }
  });
}

// ==========================================
// INICIALIZACIÓN
// ==========================================

function iniciarAplicacion() {
  inicializarReproductor();
  cargarVideos();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarAplicacion);
} else {
  iniciarAplicacion();
}
