// src/api/axiosClient.js
import axios from 'axios';

// خلق نسخة من axios بإعدادات ثابتة
const API = axios.create({
    // غير الرابط حسب السيرفر ديالك
    // XAMPP/WAMP: http://localhost/backend/api
    // MAMP: http://localhost:8888/backend/api
    baseURL: 'http://localhost/backend/api',
    
    headers: {
        'Content-Type': 'application/json',
    },
    
    // مهلة الطلب (10 ثواني)
    timeout: 10000
});

// إضافة التوكن (إذا كان عندك session/login)
API.interceptors.request.use(
    (config) => {
        // إذا كان عندك توكن فـlocalStorage
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// معالجة الردود
API.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        console.error('API Error:', error);
        return Promise.reject(error);
    }
);

export default API;