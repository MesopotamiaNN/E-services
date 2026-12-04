// ═══════════════════════════════════════════════════════
// اسم الكاش - تم تغييره إلى almustafa-v1 لإجبار المتصفح
// على مسح كاش "جامعة الناجي" القديم وتحميل الملفات الجديدة
// ═══════════════════════════════════════════════════════
const CACHE_NAME = 'almustafa-cache-v1';

// الملفات الأساسية التي سيتم تخزينها للعمل بدون إنترنت (Offline)
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

// ═══════════════════════════════════════════════════════
// 1. حدث التثبيت (Install)
// ═══════════════════════════════════════════════════════
self.addEventListener('install', (event) => {
    console.log('✅ [SW] جاري تثبيت Service Worker الجديد...');
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        }).then(() => {
            // إجبار الـ Service Worker الجديد على العمل فوراً
            return self.skipWaiting();
        })
    );
});

// ═══════════════════════════════════════════════════════
// 2. حدث التنشيط (Activate) - مسح الكاش القديم
// ═══════════════════════════════════════════════════════
self.addEventListener('activate', (event) => {
    console.log('✅ [SW] جاري تنشيط Service Worker...');
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    // إذا وجد كاش قديم لا يطابق الاسم الجديد، احذفه
                    if (cacheName !== CACHE_NAME) {
                        console.log('🗑️ [SW] تم حذف الكاش القديم:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            // السيطرة على جميع الصفحات المفتوحة فوراً
            return self.clients.claim();
        })
    );
});

// ═══════════════════════════════════════════════════════
// 3. حدث جلب البيانات (Fetch) - استراتيجية Network First
// ═══════════════════════════════════════════════════════
self.addEventListener('fetch', (event) => {
    // تجاهل الطلبات التي ليست من نوع GET (مثل طلبات Supabase POST)
    if (event.request.method !== 'GET') return;

    // تجاهل طلبات Supabase حتى لا يتم تخزينها في الكاش
    if (event.request.url.includes('supabase.co')) return;

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                // إذا كان الرد سليم، قم بتحديث الكاش به
                if (response && response.status === 200) {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return response;
            })
            .catch(() => {
                // إذا فشل الاتصال بالإنترنت، جلب الملف من الكاش
                return caches.match(event.request).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    // إذا لم يوجد بالكاش وكان الطلب صفحة HTML، أرجع index.html
                    if (event.request.headers.get('accept').includes('text/html')) {
                        return caches.match('./index.html');
                    }
                });
            })
    );
});