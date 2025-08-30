// Get DOM elements
const audioPlayer = document.getElementById('audioPlayer');
const speedSlider = document.getElementById('speedSlider');
const speedDisplay = document.getElementById('speedDisplay');
const audioFileInput = document.getElementById('audioFileInput');

// Generate a simple demo audio (for when no file is provided)
function generateDemoAudio() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const duration = 10; // 10 seconds
        const sampleRate = audioContext.sampleRate;
        const buffer = audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        const channelData = buffer.getChannelData(0);

        // Generate a simple melody
        const notes = [440, 554, 659, 440, 554, 659, 880, 784]; // A, C#, E, A, C#, E, A5, G5
        const noteLength = sampleRate * 1.25; // 1.25 seconds per note

        for (let i = 0; i < channelData.length; i++) {
            const noteIndex = Math.floor(i / noteLength) % notes.length;
            const frequency = notes[noteIndex];
            const t = (i % noteLength) / sampleRate;
            
            // Create a simple envelope to avoid clicks
            const envelope = Math.exp(-t * 2) * Math.sin(2 * Math.PI * t * 2);
            channelData[i] = Math.sin(2 * Math.PI * frequency * t) * envelope * 0.1;
        }

        // Convert to data URL
        const wav = bufferToWav(buffer);
        const blob = new Blob([wav], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        
        audioPlayer.src = url;
    } catch (error) {
        console.log('Could not generate demo audio, audio context may not be supported');
    }
}

// Simple WAV encoder
function bufferToWav(buffer) {
    const length = buffer.length;
    const arrayBuffer = new ArrayBuffer(44 + length * 2);
    const view = new DataView(arrayBuffer);
    const channelData = buffer.getChannelData(0);

    // WAV header
    const writeString = (offset, string) => {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + length * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, length * 2, true);

    // Convert samples
    let offset = 44;
    for (let i = 0; i < length; i++) {
        const sample = Math.max(-1, Math.min(1, channelData[i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
        offset += 2;
    }

    return arrayBuffer;
}

// Update playback speed function
function updatePlaybackSpeed(speed) {
    if (audioPlayer) {
        audioPlayer.playbackRate = speed;
        speedDisplay.textContent = speed.toFixed(2) + 'x';
        
        // Add visual feedback with color coding
        if (speed < 1) {
            speedDisplay.style.color = '#ff6b6b'; // Red for slower
        } else if (speed > 1) {
            speedDisplay.style.color = '#4ecdc4'; // Teal for faster
        } else {
            speedDisplay.style.color = '#feca57'; // Yellow for normal
        }
    }
}

// Set speed function for preset buttons
function setSpeed(speed) {
    speedSlider.value = speed;
    updatePlaybackSpeed(speed);
}

// File upload handler
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (file) {
        // Check if it's an audio file
        if (file.type.startsWith('audio/')) {
            const url = URL.createObjectURL(file);
            audioPlayer.src = url;
            console.log('Audio file loaded:', file.name);
        } else {
            alert('Please select a valid audio file (MP3, WAV, OGG, etc.)');
        }
    }
}

// Event Listeners
speedSlider.addEventListener('input', function() {
    const speed = parseFloat(this.value);
    updatePlaybackSpeed(speed);
});

audioFileInput.addEventListener('change', handleFileUpload);

// Audio player event listeners
audioPlayer.addEventListener('play', function() {
    document.querySelector('.container').classList.add('playing');
});

audioPlayer.addEventListener('pause', function() {
    document.querySelector('.container').classList.remove('playing');
});

audioPlayer.addEventListener('ended', function() {
    document.querySelector('.container').classList.remove('playing');
});

// Error handling for audio loading
audioPlayer.addEventListener('error', function(e) {
    console.log('Audio loading error, generating demo audio...');
    generateDemoAudio();
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Only apply shortcuts when not typing in input fields
    if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        switch(e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                setSpeed(Math.max(0.25, parseFloat(speedSlider.value) - 0.1));
                break;
            case 'ArrowRight':
                e.preventDefault();
                setSpeed(Math.min(3, parseFloat(speedSlider.value) + 0.1));
                break;
            case ' ':
                e.preventDefault();
                if (audioPlayer.paused) {
                    audioPlayer.play().catch(e => console.log('Play failed:', e.message));
                } else {
                    audioPlayer.pause();
                }
                break;
            case 'r':
            case 'R':
                e.preventDefault();
                setSpeed(1);
                break;
        }
    }
});

// Initialize the application
function init() {
    // Set initial speed
    updatePlaybackSpeed(1);
    
    // Try to generate demo audio if no source is available
    setTimeout(() => {
        if (!audioPlayer.src || audioPlayer.error) {
            generateDemoAudio();
        }
    }, 100);
}

// Start the application
init();