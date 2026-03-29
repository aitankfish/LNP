import { useRef, useImperativeHandle, forwardRef } from 'react';
import { Platform } from 'react-native';

let WebView;
try {
  WebView = require('react-native-webview').default;
} catch (e) {
  WebView = null;
}

const AudioPlayer = forwardRef((props, ref) => {
  const webRef = useRef(null);
  const resolveRef = useRef(null);
  const audioRef = useRef(null); // For web platform

  useImperativeHandle(ref, () => ({
    playBase64: (base64Data) => {
      // Web: use browser Audio directly
      if (Platform.OS === 'web') {
        return new Promise((resolve) => {
          if (audioRef.current) { audioRef.current.pause(); }
          const audio = new Audio(`data:audio/mpeg;base64,${base64Data}`);
          audioRef.current = audio;
          audio.onended = resolve;
          audio.onerror = resolve;
          audio.play().catch(resolve);
        });
      }

      // iOS/Android: use WebView
      return new Promise((resolve) => {
        resolveRef.current = resolve;
        if (!webRef.current) { resolve(); return; }
        const js = `
          (function() {
            if (window._audio) { window._audio.pause(); window._audio = null; }
            var audio = new Audio("data:audio/mpeg;base64,${base64Data}");
            window._audio = audio;
            audio.onended = function() { window.ReactNativeWebView.postMessage("ended"); };
            audio.onerror = function() { window.ReactNativeWebView.postMessage("ended"); };
            audio.play().catch(function() { window.ReactNativeWebView.postMessage("ended"); });
          })();
          true;
        `;
        webRef.current.injectJavaScript(js);
      });
    },
    stop: () => {
      if (Platform.OS === 'web') {
        if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
        return;
      }
      webRef.current?.injectJavaScript(`
        if (window._audio) { window._audio.pause(); window._audio = null; }
        true;
      `);
      if (resolveRef.current) {
        resolveRef.current();
        resolveRef.current = null;
      }
    },
  }));

  // Web: no visual component needed
  if (Platform.OS === 'web' || !WebView) return null;

  // iOS/Android: hidden WebView for audio playback
  return (
    <WebView
      ref={webRef}
      source={{ html: '<html><body></body></html>' }}
      style={{ width: 0, height: 0, position: 'absolute', opacity: 0 }}
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback={true}
      onMessage={(e) => {
        if (e.nativeEvent.data === 'ended' && resolveRef.current) {
          resolveRef.current();
          resolveRef.current = null;
        }
      }}
    />
  );
});

export default AudioPlayer;
