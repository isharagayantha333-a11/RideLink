import React, { useEffect, useRef, useState } from 'react';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
let mapsPromise;
function loadGoogleMaps() {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (!API_KEY) return Promise.reject(new Error('Google Maps API key is not configured.'));
  if (!mapsPromise) mapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(API_KEY)}`;
    script.async = true; script.defer = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = () => reject(new Error('Google Maps could not be loaded. Check your API key and billing settings.'));
    document.head.appendChild(script);
  });
  return mapsPromise;
}

export default function GoogleMapPicker({ onPick, latitude, longitude }) {
  const mapRef = useRef(null); const mapObject = useRef(null); const marker = useRef(null);
  const [message, setMessage] = useState(API_KEY ? 'Loading map…' : 'Add VITE_GOOGLE_MAPS_API_KEY to frontend/.env to enable the interactive map.');
  useEffect(() => {
    let alive = true;
    loadGoogleMaps().then(maps => {
      if (!alive || !mapRef.current) return;
      const center = { lat: Number(latitude) || 6.9271, lng: Number(longitude) || 79.8612 };
      mapObject.current = new maps.Map(mapRef.current, { center, zoom: 12, mapTypeControl: false, streetViewControl: false });
      marker.current = new maps.Marker({ map: mapObject.current, position: center, draggable: true });
      const pick = position => onPick({ latitude: position.lat(), longitude: position.lng() });
      mapObject.current.addListener('click', event => { marker.current.setPosition(event.latLng); pick(event.latLng); });
      marker.current.addListener('dragend', event => pick(event.latLng));
      setMessage('Click the map or drag the marker to select pickup location.');
    }).catch(error => { if (alive) setMessage(error.message); });
    return () => { alive = false; };
  }, []);
  const locate = () => {
    if (!navigator.geolocation) return setMessage('Browser geolocation is not available.');
    navigator.geolocation.getCurrentPosition(position => {
      const point = { lat: position.coords.latitude, lng: position.coords.longitude };
      if (mapObject.current) { mapObject.current.setCenter(point); mapObject.current.setZoom(15); marker.current?.setPosition(point); }
      onPick({ latitude: point.lat, longitude: point.lng });
      setMessage('Current location selected.');
    }, () => setMessage('Location permission was denied or unavailable.'));
  };
  return <div className="map-picker"><div className="map-picker-head"><b>Pickup location</b><button type="button" className="ghost" onClick={locate}>Use my location</button></div><div ref={mapRef} className="map-picker-canvas"/><small>{message}</small></div>;
}
