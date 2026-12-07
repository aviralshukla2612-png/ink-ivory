import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ShoppingBag, Check, ArrowRight } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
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

export default function NativeEditorScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const targetId = String(id || 'tpl-wedding-navy-01');
  const [viewMode, setViewMode] = useState('website'); // Default: website multi-slide template
  const [isPublishing, setIsPublishing] = useState(false);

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

  const activeTemplate = editorData.template;
  const resolvedPrice = Number.isFinite(Number(activeTemplate?.price)) ? Number(activeTemplate.price) : 299;
  const inCart = cartItems.some((item) => item.template?.id === activeTemplate?.id);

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
      />

      {/* 2. Main Content: Website Template Presentation (Default) OR Canvas Layout */}
      {viewMode === 'website' ? (
        <View style={styles.websiteEditorWrapper}>
          <View style={styles.websiteViewportFlex}>
            <TemplateRendererRouter
              template={activeTemplate}
              draftData={editorData.draft}
              isEditable={true}
            />
          </View>

          {/* Express Bottom Action Bar (1-Tap Publish & Pay without forced Cart detour) */}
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
  },
  websiteViewportFlex: {
    flex: 1,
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
