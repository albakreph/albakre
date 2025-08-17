import yt_dlp
from flask import Flask, render_template, request, jsonify, redirect, send_file

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/get_info', methods=['POST'])
def get_info():
    url = request.json.get('url')
    if not url:
        return jsonify({'error': 'No URL provided'}), 400

    ydl_opts = {
        'noplaylist': True,
        'quiet': True,
        'no_warnings': True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)

            # Prepare data for the frontend
            video_info = {
                'title': info.get('title', 'N/A'),
                'thumbnail': info.get('thumbnail', ''),
                'formats': []
            }

            # Filter and simplify formats
            for f in info.get('formats', []):
                # We only want formats with both video and audio, and a direct URL
                if f.get('vcodec') != 'none' and f.get('acodec') != 'none' and f.get('url'):
                    video_info['formats'].append({
                        'format_id': f.get('format_id'),
                        'resolution': f.get('resolution'),
                        'ext': f.get('ext'),
                        'filesize': f.get('filesize'),
                        'filesize_str': f.get('filesize_str'),
                    })

            # Add audio-only format (best quality)
            best_audio = next((f for f in info.get('formats', []) if f.get('vcodec') == 'none' and f.get('acodec') != 'none'), None)
            if best_audio:
                 video_info['formats'].append({
                    'format_id': best_audio.get('format_id'),
                    'resolution': 'Audio Only',
                    'ext': best_audio.get('ext', 'm4a'),
                    'filesize': best_audio.get('filesize'),
                    'filesize_str': best_audio.get('filesize_str'),
                })

            return jsonify(video_info)

    except yt_dlp.utils.DownloadError as e:
        return jsonify({'error': f'Could not process URL: {str(e)}'}), 500
    except Exception as e:
        return jsonify({'error': f'An unexpected error occurred: {str(e)}'}), 500


@app.route('/download')
def download_video():
    url = request.args.get('url')
    format_id = request.args.get('format_id')

    if not url or not format_id:
        return "Missing URL or format ID", 400

    ydl_opts = {
        'format': format_id,
        'outtmpl': 'downloads/%(title)s.%(ext)s', # Save to a folder
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            filename = ydl.prepare_filename(info)
            return send_file(filename, as_attachment=True)

    except Exception as e:
        return f"An error occurred: {str(e)}", 500


if __name__ == '__main__':
    # Using port 8080 as sometimes 5000 is taken
    # Ensure the downloads directory exists
    import os
    if not os.path.exists('downloads'):
        os.makedirs('downloads')

    app.run(host='0.0.0.0', port=8080, debug=True)
