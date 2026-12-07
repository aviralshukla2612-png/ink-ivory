import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Undo2, Redo2, Eye, Send } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { useEditorStore } from '../../store/editor.store';

export function EditorHeader({
  title = 'Edit Invitation',
  viewMode = 'website',
  onToggleViewMode,
  onPublishNow,
  isPublishing = false,
  isLiveStudio = false,
}) {
  const router = useRouter();
  const {
    draftId,
    saveStatus,
    undo,
    redo,
    canUndo,
    canRedo,
    saveCurrentDraft,
  } = useEditorStore();

  const handleSave = async () => {
    await saveCurrentDraft();
  };

  const handlePreview = async () => {
    if (saveStatus === 'unsaved') {
      await saveCurrentDraft();
    }
    if (draftId) {
      router.push(`/preview/${draftId}`);
    }
  };

  const undoAvailable = canUndo();
  const redoAvailable = canRedo();

  return (
    <View style={styles.container}>
      {/* Back Button */}
      <TouchableOpacity
        style={styles.iconBtn}
        onPress={() => router.back()}
        activeOpacity={0.7}
      >
        <ChevronLeft size={22} color={Colors.textPrimary} />
      </TouchableOpacity>

      {/* Screen Title */}
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      {/* Mode Switcher: Live Web Studio vs Canvas */}
      {onToggleViewMode && (
        <TouchableOpacity
          style={styles.modeTogglePill}
          onPress={onToggleViewMode}
          activeOpacity={0.8}
        >
          <Text style={styles.modeToggleText}>
            {viewMode === 'website' ? '✨ Live Studio' : '🎨 Canvas'}
          </Text>
        </TouchableOpacity>
      )}

      {/* Action Controls: Undo/Redo (Canvas only), Preview, Save (hidden when Live Studio already provides it), Quick Publish */}
      <View style={styles.rightCluster}>
        {viewMode === 'canvas' ? (
          <>
            <TouchableOpacity
              style={[styles.smallBtn, !undoAvailable && styles.disabledBtn]}
              onPress={undo}
              disabled={!undoAvailable}
              activeOpacity={0.7}
            >
              <Undo2 size={17} color={undoAvailable ? Colors.textPrimary : '#C0B3A8'} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.smallBtn, !redoAvailable && styles.disabledBtn]}
              onPress={redo}
              disabled={!redoAvailable}
              activeOpacity={0.7}
            >
              <Redo2 size={17} color={redoAvailable ? Colors.textPrimary : '#C0B3A8'} />
            </TouchableOpacity>
          </>
        ) : null}

        {/* Preview Button */}
        <TouchableOpacity
          style={styles.previewBtn}
          onPress={handlePreview}
          activeOpacity={0.7}
          accessibilityLabel="Preview Invitation"
        >
          <Eye size={17} color={Colors.primary} />
        </TouchableOpacity>

        {/* Save Status / Button (Live Studio handles its own save + Publish & Pay bar) */}
        {!isLiveStudio ? (
          <TouchableOpacity
            style={[
              styles.saveButton,
              saveStatus === 'saved' && styles.savedBtn,
              saveStatus === 'saving' && styles.savingBtn,
              saveStatus === 'offline' && styles.offlineBtn,
            ]}
            onPress={handleSave}
            disabled={saveStatus === 'saving'}
            activeOpacity={0.8}
          >
            {saveStatus === 'saving' ? (
              <ActivityIndicator size="small" color={Colors.textLight} />
            ) : (
              <Text style={styles.saveBtnText}>
                {saveStatus === 'saved'
                  ? 'Saved'
                  : saveStatus === 'offline'
                  ? 'Offline'
                  : 'Save'}
              </Text>
            )}
          </TouchableOpacity>
        ) : null}

        {/* Compact Express Publish button in Canvas header (Website mode has dedicated bottom dock) */}
        {viewMode === 'canvas' && onPublishNow ? (
          <TouchableOpacity
            style={styles.headerPublishBtn}
            onPress={onPublishNow}
            disabled={isPublishing}
            activeOpacity={0.85}
            accessibilityLabel="Publish and Pay"
          >
            {isPublishing ? (
              <ActivityIndicator size="small" color={Colors.champagne} />
            ) : (
              <Send size={15} color={Colors.champagne} />
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    fontFamily: 'serif',
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.3,
    maxWidth: 130,
  },
  modeTogglePill: {
    backgroundColor: 'rgba(215, 184, 117, 0.18)',
    borderWidth: 1,
    borderColor: '#D7B875',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    marginRight: 6,
  },
  modeToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8A5D18',
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previewBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(216, 183, 123, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  disabledBtn: {
    opacity: 0.45,
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  saveButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.deepBurgundy,
    minWidth: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPublishBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.deepBurgundy,
    borderWidth: 1,
    borderColor: Colors.champagneGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedBtn: {
    backgroundColor: Colors.success,
    borderColor: '#1B5E20',
  },
  savingBtn: {
    backgroundColor: Colors.primary,
  },
  offlineBtn: {
    backgroundColor: '#F57C00',
    borderColor: '#E65100',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: 0.4,
  },
});

export default EditorHeader;
