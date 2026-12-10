import React, { useEffect, useState, useRef, useMemo } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { WebView } from 'react-native-webview';
import { ShoppingBag, Check, ArrowRight } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { Config } from '../../constants/config';
import { EditorHeader } from '../../components/editor/EditorHeader';
import { InvitationCanvas } from '../../components/editor/InvitationCanvas';
import { EditorToolbar } from '../../components/editor/EditorToolbar';
import { TextEditingSheet } from '../../components/editor/TextEditingSheet';
import { ImageEditingSheet } from '../../components/editor/ImageEditingSheet';
import { MusicSelectionSheet } from '../../components/editor/MusicSelectionSheet';
import { SectionManagementSheet } from '../../components/editor/SectionManagementSheet';
import { Button } from '../../components/common/Button';
import { TemplatesService } from '../../services/templates.service';
import { DraftsService } from '../../services/drafts.service';
import { useEditorStore } from '../../store/editor.store';
import { useCartStore } from '../../store/cart.store';
import { RoyalLoadingScreen } from '../../components/common/RoyalLoadingScreen';
import { RoyalMultiSlidePresentation } from '../../components/preview/RoyalMultiSlidePresentation';
import { TemplateRendererRouter } from '../../components/templates/TemplateRendererRouter';

function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function isTrustedStudioUrl(rawUrl) {
  const reqUrl = String(rawUrl || '');
  if (!reqUrl) return false;
  if (reqUrl.startsWith('about:blank') || reqUrl.startsWith('data:')) return true;
  try {
    const parsedReq = new URL(reqUrl);
    if (!__DEV__ && parsedReq.protocol !== 'https:') return false;
    const apiHost = new URL(String(Config.API_BASE_URL || '')).hostname;
    const reqHost = parsedReq.hostname;
    if (apiHost && reqHost === apiHost) return true;
    if (__DEV__ && (reqHost === 'localhost' || reqHost === '127.0.0.1' || reqHost.startsWith('192.168.'))) {
      return true;
    }
  } catch {}
  return false;
}

export default function NativeEditorScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const targetId = String(id || 'tpl-wedding-navy-01');
  const [viewMode, setViewMode] = useState('website'); // Default: live VPS Web Studio (auto-receives all website & template updates)
  const [isPublishing, setIsPublishing] = useState(false);
  const [webStudioReady, setWebStudioReady] = useState(false);
  const [webStudioFailed, setWebStudioFailed] = useState(false);
  const webStudioRef = useRef(null);

  const {
    initEditor,
    isInitializing,
    activeTool,
    template,
    templateId: currentStoreTemplateId,
    draftId,
    saveCurrentDraft,
  } = useEditorStore();
  const cartItems = useCartStore((state) => state.items);
  const addToCart = useCartStore((state) => state.addToCart);

  const isSwitchingTemplate = Boolean(
    targetId &&
    currentStoreTemplateId &&
    targetId !== currentStoreTemplateId &&
    !targetId.startsWith('drf_')
  );

  const {
    data: editorData,
    isLoading: isFetchingData,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['editor-data', targetId],
    queryFn: async () => {
      if (targetId.startsWith('drf_')) {
        let draft = null;
        try {
          draft = await DraftsService.getDraft(targetId);
        } catch (e) {
          console.warn('Could not fetch draft, falling back to local/default:', e.message);
        }
        const templateId = draft?.templateId || 'tpl-wedding-navy-01';
        const tpl = await TemplatesService.getTemplateById(templateId);
        return { template: tpl, draft };
      } else {
        const tpl = await TemplatesService.getTemplateById(targetId);
        return { template: tpl, draft: null };
      }
    },
  });

  // Hydrate editor state when template or draft is loaded
  useEffect(() => {
    if (editorData?.template) {
      initEditor(editorData.template, editorData.draft);
    }
  }, [editorData, initEditor]);

  const activeTemplate = editorData?.template || template || null;
  const resolvedPrice = Number.isFinite(Number(activeTemplate?.price)) ? Number(activeTemplate.price) : 299;
  const inCart = cartItems.some((item) => item.template?.id === activeTemplate?.id);

  const liveStudioUrl = useMemo(() => {
    const base = String(Config.API_BASE_URL || '').trim().replace(/\/+$/, '');
    if (!base || Platform.OS === 'web') return null;
    const rawPath =
      typeof activeTemplate?.customizeUrl === 'string' && activeTemplate.customizeUrl.startsWith('/')
        ? activeTemplate.customizeUrl
        : `/customize/${encodeURIComponent(activeTemplate?.id || targetId)}`;
    const joinChar = rawPath.includes('?') ? '&' : '?';
    return `${base}${rawPath}${joinChar}embedded=app`;
  }, [activeTemplate, targetId]);

  const useLiveWebStudio = Boolean(viewMode === 'website' && liveStudioUrl && !webStudioFailed);

  if (isFetchingData || isInitializing || isSwitchingTemplate) {
    return (
      <RoyalLoadingScreen
        title="BESPOKE ATELIER"
        subtitle="INVITATION CANVAS"
        message="Initializing luxury canvas, typography & royal palette..."
      />
    );
  }

  if (isError || !editorData?.template) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorTitle}>Could not load invitation</Text>
          <Text style={styles.errorSubtext}>{error?.message || 'Unable to load template data'}</Text>
          <Button
            title="Retry"
            onPress={() => refetch()}
            variant="outline"
            size="small"
            style={{ marginTop: 14 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const persistNativeDraftFromStudio = async (payload = {}) => {
    const tpl = payload.template || activeTemplate;
    const nextFields = payload.fields || activeTemplate?.defaultFields || {};
    const nextDesign = payload.design || activeTemplate?.designConfig || {};
    const nextTitle = payload.title || `${nextFields.names || tpl?.title || 'Invitation'} Invitation`;
    const nextStatus = payload.destination === '/checkout' ? 'READY_TO_PUBLISH' : 'DRAFT';
    const currentId = useEditorStore.getState().draftId || draftId;

    if (currentId && !String(currentId).startsWith('drf_local_')) {
      try {
        const updated = await DraftsService.updateDraft(currentId, {
          title: nextTitle,
          fields: nextFields,
          design: nextDesign,
          status: nextStatus,
        });
        useEditorStore.setState({ saveStatus: 'saved' });
        return updated?.id || currentId;
      } catch (err) {
        console.warn('[Editor] Existing draft update failed, minting fresh draft:', err?.message);
      }
    }

    const created = await DraftsService.createDraft({
      templateId: tpl?.id || activeTemplate.id,
      title: nextTitle,
      fields: nextFields,
      design: nextDesign,
    });
    const resolvedId = created?.id || currentId || activeTemplate.id;
    useEditorStore.setState({ draftId: resolvedId, saveStatus: 'saved' });
    return resolvedId;
  };

  const handleWebStudioMessage = async (event) => {
    try {
      const sourceUrl = event?.nativeEvent?.url;
      if (sourceUrl && !isTrustedStudioUrl(sourceUrl)) {
        return;
      }
      const raw = event?.nativeEvent?.data;
      if (!raw) return;
      const msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'YAM_APP_CLOSE') {
        router.back();
        return;
      }

      if (msg.type === 'YAM_APP_DRAFT_SYNC' && msg.payload) {
        await persistNativeDraftFromStudio(msg.payload);
        return;
      }

      if (msg.type === 'YAM_APP_CHECKOUT' && msg.payload) {
        if (isPublishing) return;
        setIsPublishing(true);
        try {
          const payload = msg.payload;
          const resolvedId = await persistNativeDraftFromStudio(payload);
          await addToCart(payload.template || activeTemplate, { draftId: resolvedId });
          if (payload.destination === '/cart') {
            router.push('/cart');
          } else {
            router.push(`/checkout/${resolvedId}`);
          }
        } finally {
          setIsPublishing(false);
        }
      }
    } catch (err) {
      console.warn('[Editor] WebStudio bridge error:', err?.message);
    }
  };

  const hydrateWebStudioDraft = () => {
    if (!webStudioRef.current || !editorData?.draft?.fields) return;
    try {
      const serialized = safeJsonForScript({
        fields: editorData.draft.fields,
        design: editorData.draft.design || {},
      });
      webStudioRef.current.injectJavaScript(`
        (function() {
          try {
            var targetOrigin = window.location && window.location.origin ? window.location.origin : '';
            if (targetOrigin && targetOrigin !== 'null') {
              window.postMessage({ type: 'YAM_APP_HYDRATE_FIELDS', payload: ${serialized} }, targetOrigin);
            }
          } catch (e) {}
        })();
        true;
      `);
    } catch {}
  };

  const handleSaveAndContinue = async (goCheckout = true) => {
    if (isPublishing) return;
    setIsPublishing(true);
    try {
      await saveCurrentDraft();
      const latestDraftId = useEditorStore.getState().draftId || draftId || activeTemplate.id;
      await addToCart(activeTemplate, { draftId: latestDraftId });
      if (goCheckout) {
        router.push(`/checkout/${latestDraftId}`);
      } else {
        router.push('/cart');
      }
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={viewMode === 'canvas' ? ['top', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}
    >
      {/* 1. Header with Title, Mode Switcher, Undo/Redo (Canvas), Preview and Save Action */}
      <EditorHeader
        title={activeTemplate?.title?.split('—')[0]?.trim() || 'Edit Invitation'}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((prev) => (prev === 'website' ? 'canvas' : 'website'))}
        onPublishNow={() => handleSaveAndContinue(true)}
        isPublishing={isPublishing}
        isLiveStudio={useLiveWebStudio}
      />

      {/* 2. Main Content: Live VPS Web Studio (Default when online) -> Offline Template Fallback -> Native Canvas */}
      {viewMode === 'website' ? (
        <View style={styles.websiteEditorWrapper}>
          {useLiveWebStudio ? (
            <View style={styles.websiteViewportFlex}>
              <WebView
                ref={webStudioRef}
                source={{ uri: liveStudioUrl }}
                originWhitelist={
                  __DEV__
                    ? ['https://*', 'http://*', 'about:blank', 'data:*']
                    : ['https://*', 'about:blank', 'data:*']
                }
                javaScriptEnabled={true}
                domStorageEnabled={true}
                sharedCookiesEnabled={true}
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                onMessage={handleWebStudioMessage}
                onShouldStartLoadWithRequest={(req) => isTrustedStudioUrl(req?.url)}
                onLoadEnd={() => {
                  setWebStudioReady(true);
                  hydrateWebStudioDraft();
                }}
                onHttpError={(e) => {
                  if ((e?.nativeEvent?.statusCode || 0) >= 400) {
                    setWebStudioFailed(true);
                  }
                }}
                onError={() => setWebStudioFailed(true)}
                style={styles.websiteViewportFlex}
              />
              {!webStudioReady ? (
                <View style={styles.studioLoadingOverlay}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                  <Text style={styles.studioLoadingText}>Loading Live Customization Studio...</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <>
              <View style={styles.websiteViewportFlex}>
                <TemplateRendererRouter
                  template={activeTemplate}
                  draftData={editorData.draft}
                  isEditable={true}
                />
              </View>

              {/* Express Bottom Action Bar for Offline / Web Preview Mode */}
              <View style={styles.expressBottomBar}>
                <View style={styles.priceCol}>
                  <Text style={styles.priceLabel}>INSTANT LIVE</Text>
                  <Text style={styles.priceValue}>₹{resolvedPrice}</Text>
                </View>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={inCart ? 'View in Cart' : 'Save to Cart'}
                  style={[styles.cartChipBtn, inCart && styles.cartChipBtnActive]}
                  onPress={() => handleSaveAndContinue(false)}
                  disabled={isPublishing}
                  activeOpacity={0.8}
                >
                  {inCart ? (
                    <Check size={16} color={Colors.champagneGold} />
                  ) : (
                    <ShoppingBag size={16} color={Colors.deepBurgundy} />
                  )}
                  <Text style={[styles.cartChipText, inCart && styles.cartChipTextActive]}>
                    {inCart ? 'In Cart' : 'Cart'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.publishCtaBtn}
                  onPress={() => handleSaveAndContinue(true)}
                  disabled={isPublishing}
                  activeOpacity={0.85}
                >
                  {isPublishing ? (
                    <ActivityIndicator size="small" color={Colors.champagne} />
                  ) : (
                    <>
                      <Text style={styles.publishCtaText}>Publish &amp; Pay</Text>
                      <ArrowRight size={16} color={Colors.champagne} style={{ marginLeft: 6 }} />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      ) : (
        <>
          {/* Scalable Native Invitation Canvas with Pan Gesture Dragging */}
          <View style={styles.canvasContainer}>
            <InvitationCanvas />
          </View>

          {/* Dynamic Bottom Sheets for Active Tool */}
          {activeTool === 'text' || activeTool === 'style' ? (
            <TextEditingSheet />
          ) : activeTool === 'images' ? (
            <ImageEditingSheet />
          ) : activeTool === 'music' ? (
            <MusicSelectionSheet />
          ) : activeTool === 'sections' ? (
            <SectionManagementSheet />
          ) : null}

          {/* Bottom 5-Tool Toolbar */}
          <EditorToolbar />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  websiteEditorWrapper: {
    flex: 1,
    position: 'relative',
  },
  websiteViewportFlex: {
    flex: 1,
  },
  studioLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    zIndex: 10,
  },
  studioLoadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  expressBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
    elevation: 10,
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  priceCol: {
    paddingRight: 4,
  },
  priceLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.deepBurgundy,
  },
  cartChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: Colors.champagneGold,
    backgroundColor: '#FAF5ED',
  },
  cartChipBtnActive: {
    backgroundColor: Colors.deepBurgundy,
    borderColor: Colors.deepBurgundy,
  },
  cartChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.deepBurgundy,
  },
  cartChipTextActive: {
    color: Colors.champagneGold,
  },
  publishCtaBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.deepBurgundy,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  publishCtaText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.champagne,
  },
  canvasContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  errorTitle: {
    fontFamily: 'serif',
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  errorSubtext: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
});
