import React, { useMemo } from 'react';
import { Linking, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { X, Lock } from 'lucide-react-native';
import { Colors } from '../../constants/colors';

const ALLOWED_UPI_SCHEMES = ['upi:', 'tez:', 'phonepe:', 'paytmmp:', 'credpay:', 'bhim:', 'gpay:'];

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function openExternalUpiUrl(url) {
  const lower = String(url || '').toLowerCase();
  if (ALLOWED_UPI_SCHEMES.some((scheme) => lower.startsWith(scheme))) {
    Linking.openURL(url).catch(() => {});
    return true;
  }

  if (lower.startsWith('intent://')) {
    const schemeMatch = url.match(/#Intent;[^#]*\bscheme=([a-z0-9+.-]+)/i);
    const extractedScheme = schemeMatch?.[1]?.toLowerCase() || '';
    const beforeIntent = url.split('#Intent')[0].replace(/^intent:\/\//i, '');
    if (extractedScheme && ALLOWED_UPI_SCHEMES.includes(`${extractedScheme}:`)) {
      const convertedUrl = `${extractedScheme}://${beforeIntent}`;
      Linking.openURL(convertedUrl).catch(() => Linking.openURL(url).catch(() => {}));
      return true;
    }
    // Reject arbitrary non-UPI intent:// URIs
    return false;
  }

  return false;
}

export default function RazorpayWebViewModal({ visible, options, onSuccess, onCancel, onError }) {
  const html = useMemo(() => {
    if (!options) return '';
    const rzpConfig = {
      key: options.key,
      amount: options.amount,
      currency: options.currency || 'INR',
      name: 'You Are Mine',
      description: `Publication: ${options.draftTitle || 'Bespoke Invitation'}`,
      image: 'https://youaremine.online/logo.png',
      ...(options.useLiveOrderId && options.orderId ? { order_id: options.orderId } : {}),
      prefill: options.prefill || {},
      theme: { color: '#8F6E3B' },
    };

    const serialized = safeJsonForScript(rzpConfig);
    const serializedOrderId = safeJsonForScript(options.orderId || '');

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #FAF7F2; color: #2C1810; display: flex; align-items: center; justify-content: center; height: 100vh; }
    .status { text-align: center; padding: 24px; }
  </style>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body>
  <div class="status" id="msg">Opening secure Razorpay checkout...</div>
  <script>
    (function() {
      function send(type, payload) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, payload: payload || {} }));
        }
      }
      function startCheckout() {
        if (!window.Razorpay) {
          document.getElementById('msg').innerText = 'Unable to load Razorpay Checkout.';
          send('ERROR', { message: 'Failed to load Razorpay payment script.' });
          return;
        }
        var cfg = ${serialized};
        cfg.handler = function(res) {
          send('SUCCESS', {
            orderId: res.razorpay_order_id || ${serializedOrderId},
            paymentId: res.razorpay_payment_id,
            signature: res.razorpay_signature || ''
          });
        };
        cfg.modal = {
          ondismiss: function() {
            send('CANCELLED', {});
          }
        };
        try {
          var rzp = new window.Razorpay(cfg);
          rzp.on('payment.failed', function(err) {
            send('ERROR', { message: (err && err.error && err.error.description) || 'Payment failed.' });
          });
          rzp.open();
        } catch (e) {
          send('ERROR', { message: e && e.message ? e.message : 'Checkout launch failed.' });
        }
      }
      if (document.readyState === 'complete') {
        startCheckout();
      } else {
        window.addEventListener('load', startCheckout);
      }
    })();
  </script>
</body>
</html>`;
  }, [options]);

  if (!visible || !options) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Lock size={14} color={Colors.primary} />
            <Text style={styles.title}>Secure Razorpay Checkout</Text>
          </View>
          <TouchableOpacity onPress={onCancel} style={styles.closeBtn} activeOpacity={0.7}>
            <X size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <WebView
          source={{ html, baseUrl: 'https://youaremine.online' }}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          javaScriptCanOpenWindowsAutomatically={true}
          setSupportMultipleWindows={false}
          allowFileAccess={false}
          allowFileAccessFromFileURLs={false}
          allowUniversalAccessFromFileURLs={false}
          mixedContentMode="never"
          originWhitelist={[
            'https://*',
            ...(typeof __DEV__ !== 'undefined' && __DEV__ ? ['http://*'] : []),
            'about:blank',
            'upi://*',
            'tez://*',
            'phonepe://*',
            'paytmmp://*',
            'credpay://*',
            'bhim://*',
            'gpay://*',
            'intent://*',
          ]}
          onShouldStartLoadWithRequest={(request) => {
            const url = request?.url || '';
            if (url.startsWith('https://') || url === 'about:blank') {
              return true;
            }
            if (openExternalUpiUrl(url)) {
              return false;
            }
            return false;
          }}
          onMessage={(event) => {
            try {
              const parsed = JSON.parse(event.nativeEvent.data);
              if (parsed.type === 'SUCCESS' && onSuccess) {
                onSuccess({
                  provider: 'razorpay',
                  orderId: parsed.payload?.orderId,
                  paymentId: parsed.payload?.paymentId,
                  signature: parsed.payload?.signature || '',
                });
              } else if (parsed.type === 'CANCELLED' && onCancel) {
                onCancel();
              } else if (parsed.type === 'ERROR' && onError) {
                onError(new Error(parsed.payload?.message || 'Razorpay payment failed'));
              }
            } catch {}
          }}
        />
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FAF7F2' },
  header: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
    backgroundColor: '#FFFFFF',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'serif' },
  closeBtn: { padding: 6, borderRadius: 16, backgroundColor: Colors.cream },
});
