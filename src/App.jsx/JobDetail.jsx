// src/pages/JobDetail.jsx
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import API from '../api/axiosClient';  // ✅ استيراد الـAPI

function JobDetail() {
    const { id } = useParams();  // job_id من الرابط
    const [coverLetter, setCoverLetter] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    // المستخدم الحالي (مثال: من localStorage أو Context)
    const userId = localStorage.getItem('user_id');  // أو من context

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!coverLetter.trim()) {
            setMessage('✏️ يرجى كتابة رسالة التحفيز');
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            const response = await API.post('/apply.php', {
                job_id: parseInt(id),
                freelancer_id: parseInt(userId),
                cover_letter: coverLetter
            });

            if (response.data.success) {
                setMessage('✅ ' + response.data.message);
                setCoverLetter('');  // تفريغ الحقل
            } else {
                setMessage('❌ ' + response.data.message);
            }
        } catch (error) {
            console.error('خطأ:', error);
            setMessage('❌ حدث خطأ تقني. تأكد من الاتصال بالسيرفر');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold mb-4">تقديم على المهمة</h2>
            
            {message && (
                <div className={`p-3 rounded mb-4 ${message.includes('✅') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {message}
                </div>
            )}
            
            <form onSubmit={handleSubmit}>
                <textarea
                    className="w-full p-3 border rounded-lg mb-4"
                    rows="6"
                    placeholder="📝 اكتب رسالة التحفيز هنا..."
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    disabled={loading}
                />
                
                <div className="flex gap-3">
                    <button
                        type="button"
                        className="px-4 py-2 bg-gray-300 rounded-lg"
                        onClick={() => window.history.back()}
                    >
                        إلغاء
                    </button>
                    
                    <button
                        type="submit"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
                        disabled={loading}
                    >
                        {loading ? 'جاري الإرسال...' : '📤 إرسال التقديم'}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default JobDetail;