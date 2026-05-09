import { useState, useEffect } from 'react';
import { Head } from '@inertiajs/react';
import { Trash2, Edit2, Plus, MapPin } from 'lucide-react';
import RouteMap from '@/components/route-map';
import { apiService } from '@/services/api';
import { Clock, Navigation2, Thermometer, MapPin as MapPinIcon, Sun } from 'lucide-react';

const GET_RUTAS = `
  query GetRutas {
    rutas {
      id
      nombre
      origen
      destino
    }
  }
`;

const CREATE_RUTA = `
  mutation CreateRuta($nombre: String!, $origen: String!, $destino: String!) {
    createRuta(nombre: $nombre, origen: $origen, destino: $destino) {
      id
      nombre
      origen
      destino
    }
  }
`;

const UPDATE_RUTA = `
  mutation UpdateRuta($id: ID!, $nombre: String!, $origen: String!, $destino: String!) {
    updateRuta(id: $id, nombre: $nombre, origen: $origen, destino: $destino) {
      id
      nombre
      origen
      destino
    }
  }
`;

const DELETE_RUTA = `
  mutation DeleteRuta($id: ID!) {
    deleteRuta(id: $id) {
      id
    }
  }
`;

export default function RutasIndex() {
    const [rutas, setRutas] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [formState, setFormState] = useState({ id: '', nombre: '', origen: '', destino: '' });
    const [isEditing, setIsEditing] = useState(false);
    const [activeRuta, setActiveRuta] = useState<any>(null);
    const [routeInfo, setRouteInfo] = useState<{distance: number, duration: number, destCoords: [number, number]} | null>(null);
    const [weather, setWeather] = useState<any>(null);
    const [sunInfo, setSunInfo] = useState<any>(null);

    const loadRutas = async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const data = await apiService.fetchGraphQL(GET_RUTAS);
            setRutas(data.rutas);
        } catch (err: any) {
            console.error(err);
            setErrorMsg(err.message || 'Error desconocido');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadRutas();
    }, []);

    // Weather interval
    useEffect(() => {
        if (!routeInfo?.destCoords) return;

        let isMounted = true;
        const fetchExtraData = async () => {
            try {
                const [w, s] = await Promise.all([
                    apiService.getWeather(routeInfo.destCoords[0], routeInfo.destCoords[1]),
                    apiService.getSunriseSunset(routeInfo.destCoords[0], routeInfo.destCoords[1])
                ]);
                if (isMounted) {
                    setWeather(w);
                    setSunInfo(s);
                }
            } catch (err) {
                console.error('Error fetching extra data', err);
            }
        };

        // Fetch immediately
        fetchExtraData();

        // Refresh every 5 minutes (300000 ms)
        const interval = setInterval(fetchExtraData, 300000);
        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [routeInfo?.destCoords]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (isEditing) {
                await apiService.fetchGraphQL(UPDATE_RUTA, {
                    id: formState.id,
                    nombre: formState.nombre,
                    origen: formState.origen,
                    destino: formState.destino,
                });
            } else {
                await apiService.fetchGraphQL(CREATE_RUTA, {
                    nombre: formState.nombre,
                    origen: formState.origen,
                    destino: formState.destino,
                });
            }
            setFormState({ id: '', nombre: '', origen: '', destino: '' });
            setIsEditing(false);
            loadRutas();
        } catch (err: any) {
            console.error(err);
            alert('Error al guardar: ' + (err.message || 'Desconocido'));
        }
    };

    const handleEdit = (ruta: any) => {
        setFormState(ruta);
        setIsEditing(true);
    };

    const handleDelete = async (id: string) => {
        if (confirm('¿Estás seguro de eliminar esta ruta?')) {
            try {
                await apiService.fetchGraphQL(DELETE_RUTA, { id });
                if (activeRuta?.id === id) {
                    setActiveRuta(null);
                    setRouteInfo(null);
                    setWeather(null);
                    setSunInfo(null);
                }
                loadRutas();
            } catch (err: any) {
                console.error(err);
                alert('Error al eliminar: ' + (err.message || 'Desconocido'));
            }
        }
    };

    return (
        <>
            <Head title="Rutas" />
            <div className="p-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Panel Izquierdo: Formulario y Lista */}
                <div className="lg:col-span-1 space-y-6">
                    {/* Formulario */}
                    <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-800 p-6">
                        <h2 className="text-xl font-bold mb-4 text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                            <MapPin className="text-indigo-600" />
                            {isEditing ? 'Editar Ruta' : 'Nueva Ruta'}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Nombre</label>
                                <input
                                    required
                                    type="text"
                                    value={formState.nombre}
                                    onChange={e => setFormState({...formState, nombre: e.target.value})}
                                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-600 focus:outline-none dark:text-white"
                                    placeholder="Ej: Ruta Madrid-Barcelona"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Origen</label>
                                <input
                                    required
                                    type="text"
                                    value={formState.origen}
                                    onChange={e => setFormState({...formState, origen: e.target.value})}
                                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-600 focus:outline-none dark:text-white"
                                    placeholder="Ej: Madrid, España"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Destino</label>
                                <input
                                    required
                                    type="text"
                                    value={formState.destino}
                                    onChange={e => setFormState({...formState, destino: e.target.value})}
                                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-600 focus:outline-none dark:text-white"
                                    placeholder="Ej: Barcelona, España"
                                />
                            </div>
                            <div className="flex items-center gap-2 pt-2">
                                <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors flex items-center justify-center gap-2">
                                    {isEditing ? <Edit2 size={16} /> : <Plus size={16} />}
                                    {isEditing ? 'Actualizar' : 'Crear'}
                                </button>
                                {isEditing && (
                                    <button type="button" onClick={() => { setIsEditing(false); setFormState({id:'', nombre:'', origen:'', destino:''}) }} className="bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg px-4 py-2 text-sm font-medium transition-colors">
                                        Cancelar
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    {/* Lista de Rutas */}
                    <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-800 p-6 overflow-hidden">
                        <h3 className="text-lg font-bold mb-4 text-neutral-800 dark:text-neutral-100">Mis Rutas</h3>
                        {loading ? (
                            <div className="animate-pulse flex space-x-4">
                                <div className="flex-1 space-y-4 py-1">
                                    <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-3/4"></div>
                                    <div className="space-y-2">
                                        <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded"></div>
                                        <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-5/6"></div>
                                    </div>
                                </div>
                            </div>
                        ) : errorMsg ? (
                            <div className="text-red-500 text-sm p-4 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-200 dark:border-red-900/30">
                                <strong>Error cargando rutas:</strong> {errorMsg}
                            </div>
                        ) : (
                            <ul className="space-y-3">
                                {rutas.length === 0 && <p className="text-sm text-neutral-500">No hay rutas creadas.</p>}
                                {rutas.map((ruta: any) => (
                                    <li 
                                        key={ruta.id} 
                                        onClick={() => {
                                            if (activeRuta?.id !== ruta.id) {
                                                setActiveRuta(ruta);
                                                setRouteInfo(null);
                                                setWeather(null);
                                                setSunInfo(null);
                                            }
                                        }}
                                        className={`group cursor-pointer rounded-xl p-3 border transition-all duration-200 ${activeRuta?.id === ruta.id ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' : 'border-neutral-200 dark:border-neutral-800 hover:border-indigo-300 dark:hover:border-indigo-700'}`}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h4 className="font-semibold text-neutral-800 dark:text-neutral-200">{ruta.nombre}</h4>
                                                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-1">{ruta.origen} &rarr; {ruta.destino}</p>
                                            </div>
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={(e) => { e.stopPropagation(); handleEdit(ruta); }} className="p-1.5 text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-md transition-colors">
                                                    <Edit2 size={14} />
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); handleDelete(ruta.id); }} className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-md transition-colors">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Panel Derecho: Mapa y Widgets */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Widgets Info */}
                    {activeRuta && routeInfo && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white dark:bg-neutral-900 p-4 rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-800 flex flex-col items-start gap-2">
                                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
                                    <Navigation2 size={20} />
                                </div>
                                <div>
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Distancia</p>
                                    <p className="text-lg font-bold text-neutral-800 dark:text-neutral-100">
                                        {(routeInfo.distance / 1000).toFixed(1)} km
                                    </p>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-neutral-900 p-4 rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-800 flex flex-col items-start gap-2">
                                <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl">
                                    <Clock size={20} />
                                </div>
                                <div>
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Tiempo</p>
                                    <p className="text-lg font-bold text-neutral-800 dark:text-neutral-100">
                                        {Math.floor(routeInfo.duration / 3600) > 0 ? `${Math.floor(routeInfo.duration / 3600)}h ` : ''}
                                        {Math.floor((routeInfo.duration % 3600) / 60)}m
                                    </p>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-neutral-900 p-4 rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-800 flex flex-col items-start gap-2">
                                <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
                                    <Thermometer size={20} />
                                </div>
                                <div>
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Clima</p>
                                    <p className="text-lg font-bold text-neutral-800 dark:text-neutral-100">
                                        {weather ? `${weather.temperature}°C` : '...'}
                                    </p>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-neutral-900 p-4 rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-800 flex flex-col items-start gap-2">
                                <div className="p-2 bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-xl">
                                    <Sun size={20} />
                                </div>
                                <div>
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Atardecer</p>
                                    <p className="text-lg font-bold text-neutral-800 dark:text-neutral-100">
                                        {sunInfo ? new Date(sunInfo.sunset).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '...'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-800 p-6 h-[500px] flex flex-col">
                        <h2 className="text-xl font-bold mb-4 text-neutral-800 dark:text-neutral-100">Visualización en Mapa</h2>
                        <div className="flex-1 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center relative">
                            {activeRuta ? (
                                <RouteMap 
                                    origen={activeRuta.origen} 
                                    destino={activeRuta.destino} 
                                    onRouteLoaded={setRouteInfo}
                                />
                            ) : (
                                <div className="text-center p-6 text-neutral-500 dark:text-neutral-400">
                                    <MapPinIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                    <p>Selecciona una ruta de la lista para verla en el mapa.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

RutasIndex.layout = {
    breadcrumbs: [
        {
            title: 'Rutas',
            href: '/rutas',
        },
    ],
};
