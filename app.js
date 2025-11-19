// app.js
// Aplicación React (CDN) que consume JSONPlaceholder usando Axios.
// Autor: (Tu nombre) - Final Programación 3
// Notas: funciones y comentarios en español, manejo de loading y errores, toasts en pantalla.

const { useState, useEffect, Fragment } = React;
const root = ReactDOM.createRoot(document.getElementById('root'));

// URL base
const BASE_URL = 'https://jsonplaceholder.typicode.com';

// Componente Toast simple
function Toasts({toasts, removerToast}){
  return React.createElement('div', {className:'toast-container'},
    toasts.map(t => React.createElement('div', {
      key: t.id,
      className: `toast ${t.type === 'success' ? 'toast-success' : 'toast-error'}`,
      onClick: () => removerToast(t.id)
    }, t.message))
  );
}

// Componente Modal editar
function ModalEditar({post, onCerrar, onGuardar}){
  const [titulo, setTitulo] = useState(post.title);
  const [cuerpo, setCuerpo] = useState(post.body);
  const [guardando, setGuardando] = useState(false);

  async function guardarCambios(){
    setGuardando(true);
    try{
      // Llamada PUT a la API
      const resp = await axios.put(`${BASE_URL}/posts/${post.id}`, {
        id: post.id,
        title: titulo,
        body: cuerpo,
        userId: post.userId
      });
      onGuardar(resp.data);
    }catch(err){
      onGuardar({ error: true, details: err.toString() });
    }finally{
      setGuardando(false);
    }
  }

  return React.createElement('div', {className:'modal-backdrop'},
    React.createElement('div', {className:'modal'},
      React.createElement('div', {className:'modal-header'},
        React.createElement('h3', null, 'Editar publicación'),
        React.createElement('button', {className:'btn btn-ghost', onClick:onCerrar}, 'Cerrar')
      ),
      React.createElement('div', {},
        React.createElement('div', {className:'form-group'},
          React.createElement('label', null, 'Título'),
          React.createElement('input', {
            type:'text', value: titulo, onChange: e => setTitulo(e.target.value)
          })
        ),
        React.createElement('div', {className:'form-group'},
          React.createElement('label', null, 'Cuerpo'),
          React.createElement('textarea', {
            value: cuerpo, onChange: e => setCuerpo(e.target.value)
          })
        ),
        React.createElement('div', {style:{display:'flex', gap:10, justifyContent:'flex-end'}},
          React.createElement('button', {
            className:'btn btn-ghost', onClick:onCerrar, disabled:guardando
          }, 'Cancelar'),
          React.createElement('button', {
            className:'btn btn-primary', onClick:guardarCambios, disabled:guardando
          }, guardando ? 'Guardando...' : 'Guardar')
        )
      )
    )
  );
}

// Componente principal App
function App(){
  // estados principales
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // filtros locales
  const [filtroTexto, setFiltroTexto] = useState('');
  const [filtroCampo, setFiltroCampo] = useState('title'); // title | body

  // formulario crear
  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [nuevoBody, setNuevoBody] = useState('');
  const [creando, setCreando] = useState(false);

  // editar modal
  const [modoEditarPost, setModoEditarPost] = useState(null); // post a editar

  // toasts
  const [toasts, setToasts] = useState([]);

  // helpers toasts
  function agregarToast(message, type='success'){
    const id = Math.random().toString(36).slice(2,9);
    const t = { id, message, type };
    setToasts(prev => [t, ...prev]);
    // autodestruir después de 5s
    setTimeout(() => removerToast(id), 5000);
  }
  function removerToast(id){
    setToasts(prev => prev.filter(t => t.id !== id));
  }

  // Cargar posts (primeros 10)
  useEffect(() => {
    let cancel = false;
    async function cargar(){
      setLoading(true);
      setError(null);
      try{
        const resp = await axios.get(`${BASE_URL}/posts`);
        if (cancel) return;
        // limitar a primeros 10
        setPosts(resp.data.slice(0,10));
      }catch(err){
        console.error('Error GET posts:', err);
        setError('No se pudo cargar las publicaciones. Revise la consola.');
        agregarToast('Error cargando posts: ' + (err.message || err.toString()), 'error');
      }finally{
        if(!cancel) setLoading(false);
      }
    }
    cargar();
    return () => { cancel = true; }
  }, []);

  // filtros locales: aplicar sobre posts ya cargados
  const postsFiltrados = posts.filter(p => {
    const campo = filtroCampo === 'title' ? p.title : p.body;
    return campo.toLowerCase().includes(filtroTexto.toLowerCase());
  });

  // Crear nueva publicación (POST)
  async function crearPublicacion(e){
    e.preventDefault();
    if(!nuevoTitulo.trim() || !nuevoBody.trim()){
      agregarToast('Título y cuerpo son requeridos', 'error');
      return;
    }
    setCreando(true);
    try{
      const resp = await axios.post(`${BASE_URL}/posts`, {
        title: nuevoTitulo,
        body: nuevoBody,
        userId: 1
      });
      // Mostrar respuesta en toast y agregar a lista local (simulado)
      agregarToast('Publicación creada (respuesta del servidor recibida)', 'success');
      // La API de JSONPlaceholder devuelve el objeto creado con id simulado.
      setPosts(prev => [resp.data, ...prev].slice(0,10)); // mantener hasta 10
      // limpiar form
      setNuevoTitulo('');
      setNuevoBody('');
    }catch(err){
      console.error('Error POST:', err);
      agregarToast('Error al crear: ' + (err.message || err.toString()), 'error');
    }finally{
      setCreando(false);
    }
  }

  // Guardar edición (desde modal)
  function manejarGuardarEdicion(respuesta){
    if(respuesta && respuesta.error){
      agregarToast('Error al editar: ' + respuesta.details, 'error');
    } else {
      // Actualizar la lista localmente con los datos devueltos
      setPosts(prev => prev.map(p => p.id === respuesta.id ? respuesta : p));
      agregarToast('Publicación actualizada (respuesta del servidor recibida)', 'success');
    }
    setModoEditarPost(null);
  }

  return React.createElement(Fragment, null,
    React.createElement('div', {className:'container'},
      React.createElement('div', {className:'header'},
        React.createElement('div', null,
          React.createElement('div', {className:'h1'}, 'Final Programación 3 — Posts (JSONPlaceholder)'),
          React.createElement('div', {style:{fontSize:13, color:'#555'}}, 'GET, POST, PUT usando Axios — Interfaz limpia, filtros locales, loading y errores.')
        ),
        React.createElement('div', {style:{fontSize:13, color:'#555'}}, `Fuente: ${BASE_URL}`)
      ),

      React.createElement('div', {className:'layout'},
        // === IZQUIERDA: Lista de posts ===
        React.createElement('div', {className:'card'},
          React.createElement('h3', null, 'Publicaciones'),
          React.createElement('div', {className:'filters'},
            React.createElement('select', {
              value: filtroCampo,
              onChange: e => setFiltroCampo(e.target.value),
              className: 'input-filter'
            }, React.createElement('option', {value:'title'}, 'Filtrar por título'),
               React.createElement('option', {value:'body'}, 'Filtrar por cuerpo')),
            React.createElement('input', {
              className:'input-filter',
              placeholder: 'Buscar...',
              value: filtroTexto,
              onChange: e => setFiltroTexto(e.target.value)
            }),
            React.createElement('div', {style:{marginLeft:'auto', fontSize:13, color:'#666'}},
              React.createElement('strong', null, posts.length), ' cargados'
            )
          ),

          loading ? React.createElement('div', {className:'loading'}, 'Cargando posts...') :
          error ? React.createElement('div', {className:'loading'}, error) :
          React.createElement('div', {className:'post-list'},
            postsFiltrados.map(p =>
              React.createElement('div', {className:'post', key:p.id},
                React.createElement('div', {style:{flex:'1 1 auto'}},
                  React.createElement('div', {className:'post-title'}, `${p.id}. ${p.title}`),
                  React.createElement('div', {className:'post-body'}, p.body)
                ),
                React.createElement('div', {style:{display:'flex', flexDirection:'column', gap:8}},
                  React.createElement('button', {
                    className:'btn btn-ghost',
                    onClick: () => { setModoEditarPost(p); }
                  }, 'Editar'),
                  React.createElement('button', {
                    className:'btn', style:{background:'#f3f4f6'}, onClick: () => {
                      // mostrar detalles en toast (ejemplo)
                      agregarToast(`Post ${p.id}: "${p.title}"`, 'success');
                    }
                  }, 'Detalles')
                )
              )
            )
          )
        ),

        // === DERECHA: Formulario crear ===
        React.createElement('div', {className:'card'},
          React.createElement('h3', null, 'Crear nueva publicación'),
          React.createElement('form', {onSubmit: crearPublicacion},
            React.createElement('div', {className:'form-group'},
              React.createElement('label', null, 'Título'),
              React.createElement('input', {
                type:'text', value: nuevoTitulo, onChange: e => setNuevoTitulo(e.target.value), placeholder:'Título'
              })
            ),
            React.createElement('div', {className:'form-group'},
              React.createElement('label', null, 'Cuerpo'),
              React.createElement('textarea', {
                value: nuevoBody, onChange: e => setNuevoBody(e.target.value), placeholder:'Contenido'
              })
            ),
            React.createElement('div', {style:{display:'flex', gap:8, justifyContent:'flex-end'}},
              React.createElement('button', {type:'submit', className:'btn btn-primary', disabled:creando},
                creando ? 'Creando...' : 'Crear'
              )
            ),
            React.createElement('div', {style:{marginTop:10, fontSize:13, color:'#666'}},
              'Al crear se enviará userId = 1. La respuesta del servidor se muestra en un toast y se añade localmente (simulado).'
            )
          )
        )
      )
    ),

    // Toasts
    React.createElement(Toasts, {toasts, removerToast}),

    // Modal editar
    modoEditarPost ? React.createElement(ModalEditar, {
      post: modoEditarPost,
      onCerrar: () => setModoEditarPost(null),
      onGuardar: manejarGuardarEdicion
    }) : null
  );
}

root.render(React.createElement(App));
