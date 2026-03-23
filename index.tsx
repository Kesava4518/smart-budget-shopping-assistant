import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Register Service Worker for Offline Functionality
if ('serviceWorker' in navigator) {
  const swCode = `
    const CACHE_NAME = 'smart-shopper-cache-v1';

    self.addEventListener('install', (event) => {
      // Perform install steps
      event.waitUntil(self.skipWaiting());
    });

    self.addEventListener('activate', (event) => {
      // Clean up old caches
      event.waitUntil(
        caches.keys().then(cacheNames => {
          return Promise.all(
            cacheNames.map(cache => {
              if (cache !== CACHE_NAME) {
                return caches.delete(cache);
              }
            })
          );
        }).then(() => self.clients.claim())
      );
    });

    self.addEventListener('fetch', (event) => {
      // Only cache GET requests
      if (event.request.method !== 'GET') return;

      // Skip caching for Gemini API calls
      if (event.request.url.includes('generativelanguage.googleapis.com')) return;

      event.respondWith(
        caches.open(CACHE_NAME).then((cache) => {
          return cache.match(event.request).then((cachedResponse) => {
            const fetchPromise = fetch(event.request)
              .then((networkResponse) => {
                // Check if we received a valid response
                if (networkResponse && networkResponse.status === 200 && (networkResponse.type === 'basic' || networkResponse.type === 'cors')) {
                  cache.put(event.request, networkResponse.clone());
                }
                return networkResponse;
              })
              .catch((err) => {
                // If we have a cached response, we suppress the network error
                if (cachedResponse) {
                  // console.log('Network failed, serving from cache');
                  return cachedResponse; 
                }
                // Otherwise, we let the error propagate (or we could return a fallback offline page here)
                throw err;
              });

            // Return the cached response immediately if available, 
            // otherwise wait for the network response.
            return cachedResponse || fetchPromise;
          });
        })
      );
    });
  `;
  
  // Create a blob for the service worker code to avoid needing a separate file
  const blob = new Blob([swCode], { type: 'application/javascript' });
  const swUrl = URL.createObjectURL(blob);

  window.addEventListener('load', () => {
    navigator.serviceWorker.register(swUrl)
      .then(registration => {
        console.log('ServiceWorker registration successful with scope: ', registration.scope);
      })
      .catch(error => {
        console.log('ServiceWorker registration failed: ', error);
      });
  });
}


const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);