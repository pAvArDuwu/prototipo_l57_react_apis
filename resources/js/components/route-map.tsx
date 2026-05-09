import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { apiService } from '@/services/api';

// Fix leaflet icon paths
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface RouteMapProps {
    origen: string;
    destino: string;
    onRouteLoaded?: (data: { distance: number, duration: number, destCoords: [number, number] } | null) => void;
}

const FitBounds = ({ routeGeojson, origenCoords, destinoCoords }: any) => {
    const map = useMap();
    useEffect(() => {
        if (routeGeojson) {
            const layer = L.geoJSON(routeGeojson);
            map.fitBounds(layer.getBounds(), { padding: [50, 50] });
        } else if (origenCoords && destinoCoords) {
            const bounds = L.latLngBounds(origenCoords, destinoCoords);
            map.fitBounds(bounds, { padding: [50, 50] });
        } else if (origenCoords) {
            map.setView(origenCoords, 13);
        }
    }, [map, routeGeojson, origenCoords, destinoCoords]);
    return null;
};

export default function RouteMap({ origen, destino, onRouteLoaded }: RouteMapProps) {
    const [origenCoords, setOrigenCoords] = useState<[number, number] | null>(null);
    const [destinoCoords, setDestinoCoords] = useState<[number, number] | null>(null);
    const [routeGeojson, setRouteGeojson] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!origen || !destino) return;

        const fetchRoute = async () => {
            setLoading(true);
            setError('');
            if (onRouteLoaded) onRouteLoaded(null);

            try {
                // 1. & 2. Geocode Origen y Destino simultáneamente usando nuestro servicio
                const [oCoords, dCoords] = await Promise.all([
                    apiService.geocode(origen),
                    apiService.geocode(destino)
                ]);

                if (oCoords && dCoords) {
                    setOrigenCoords(oCoords);
                    setDestinoCoords(dCoords);

                    // 3. Obtener ruta de OSRM
                    const routeData = await apiService.getRouteInfo(oCoords, dCoords);
                    
                    if (routeData) {
                        setRouteGeojson(routeData.geometry);
                        
                        // Notificamos al componente padre sobre la información extra (distancia, duración, coordenadas para el clima)
                        if (onRouteLoaded) {
                            onRouteLoaded({
                                distance: routeData.distance,
                                duration: routeData.duration,
                                destCoords: dCoords
                            });
                        }
                    } else {
                        setError('No se pudo encontrar una ruta entre estos puntos.');
                    }
                } else {
                    setError('No se encontraron coordenadas para el origen o destino especificados.');
                }
            } catch (err) {
                console.error(err);
                setError('Error al obtener los datos de la ruta.');
            } finally {
                setLoading(false);
            }
        };

        // Debounce to avoid spamming Nominatim API
        const timeout = setTimeout(fetchRoute, 1000);
        return () => clearTimeout(timeout);
    }, [origen, destino]); // No incluimos onRouteLoaded para evitar re-renders cíclicos

    return (
        <div className="relative w-full h-full min-h-[400px] rounded-xl overflow-hidden shadow-lg border border-neutral-200 dark:border-neutral-800">
            {loading && (
                <div className="absolute inset-0 bg-white/50 dark:bg-black/50 z-[1000] flex items-center justify-center backdrop-blur-sm">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                </div>
            )}
            
            {error && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000] bg-red-100 text-red-700 px-4 py-2 rounded-full shadow-md text-sm font-medium">
                    {error}
                </div>
            )}

            <MapContainer 
                center={[40.4168, -3.7038]} // Default Madrid
                zoom={5} 
                style={{ height: '100%', width: '100%', minHeight: '400px' }}
                zoomControl={false}
            >
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                />
                
                {origenCoords && (
                    <Marker position={origenCoords}>
                        <Popup>Origen: {origen}</Popup>
                    </Marker>
                )}
                
                {destinoCoords && (
                    <Marker position={destinoCoords}>
                        <Popup>Destino: {destino}</Popup>
                    </Marker>
                )}

                {routeGeojson && (
                    <GeoJSON 
                        key={JSON.stringify(routeGeojson)} 
                        data={routeGeojson} 
                        style={{ color: '#4f46e5', weight: 5, opacity: 0.7 }} 
                    />
                )}
                
                <FitBounds routeGeojson={routeGeojson} origenCoords={origenCoords} destinoCoords={destinoCoords} />
            </MapContainer>
        </div>
    );
}
