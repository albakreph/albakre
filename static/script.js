document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('video-form');
    const videoUrlInput = document.getElementById('video-url');
    const videoInfoDiv = document.getElementById('video-info');
    const videoTitleH2 = document.getElementById('video-title');
    const videoThumbnailImg = document.getElementById('video-thumbnail');
    const formatsContainer = document.getElementById('formats-container');
    const loadingDiv = document.getElementById('loading');
    const errorDiv = document.getElementById('error');
    const errorMessageP = document.getElementById('error-message');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const url = videoUrlInput.value.trim();

        if (!url) {
            showError('الرجاء إدخال رابط صالح.');
            return;
        }

        // Reset UI
        hideAllMessages();
        videoInfoDiv.classList.add('hidden');
        loadingDiv.classList.remove('hidden');

        try {
            const response = await fetch('/api/get_info', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ url: url }),
            });

            const data = await response.json();
            loadingDiv.classList.add('hidden');

            if (response.ok) {
                displayVideoInfo(data, url);
            } else {
                showError(data.error || 'حدث خطأ غير متوقع.');
            }

        } catch (error) {
            loadingDiv.classList.add('hidden');
            showError('فشل الاتصال بالخادم. الرجاء المحاولة مرة أخرى.');
            console.error('Fetch Error:', error);
        }
    });

    function displayVideoInfo(data, originalUrl) {
        videoTitleH2.textContent = data.title;
        videoThumbnailImg.src = data.thumbnail;
        videoThumbnailImg.alt = data.title;

        formatsContainer.innerHTML = ''; // Clear previous formats

        if (data.formats && data.formats.length > 0) {
            data.formats.forEach(format => {
                const formatItem = document.createElement('div');
                formatItem.className = 'format-item';

                const formatLabel = document.createElement('span');
                formatLabel.className = 'format-label';
                let label = `${format.resolution} (${format.ext.toUpperCase()})`;
                if (format.filesize_str) {
                    label += ` - ${format.filesize_str}`;
                }
                formatLabel.textContent = label;

                const downloadLink = document.createElement('a');
                downloadLink.className = 'download-btn';
                // Encode components to ensure URL is safe
                const downloadUrl = `/download?url=${encodeURIComponent(originalUrl)}&format_id=${encodeURIComponent(format.format_id)}`;
                downloadLink.href = downloadUrl;
                downloadLink.textContent = 'تحميل';
                // To make it download directly instead of navigating in some cases
                downloadLink.setAttribute('target', '_blank');

                formatItem.appendChild(formatLabel);
                formatItem.appendChild(downloadLink);
                formatsContainer.appendChild(formatItem);
            });
        } else {
            formatsContainer.textContent = 'لم يتم العثور على صيغ تحميل متاحة.';
        }

        videoInfoDiv.classList.remove('hidden');
    }

    function showError(message) {
        errorMessageP.textContent = message;
        errorDiv.classList.remove('hidden');
    }

    function hideAllMessages() {
        loadingDiv.classList.add('hidden');
        errorDiv.classList.add('hidden');
    }
});
