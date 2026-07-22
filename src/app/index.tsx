import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { useOtpAutofill } from "../hooks/useOtpAutofill";

export default function IndexScreen() {
  const {
    appHash,
    hashLoading,
    hashError,
    isListening,
    receivedOtp,
    receivedMessage,
    listenerError,
    timerSeconds,
    isTimerActive,
    startListener,
    stopListener,
    clearReceived,
  } = useOtpAutofill();

  const [copiedHash, setCopiedHash] = useState<boolean>(false);
  const [copiedSms, setCopiedSms] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const sampleSmsText = `123456 ${appHash ?? "11CharAppHash"}`;

  const handleCopyHash = async () => {
    if (appHash) {
      await Clipboard.setStringAsync(appHash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const handleCopySampleSms = async () => {
    await Clipboard.setStringAsync(sampleSmsText);
    setCopiedSms(true);
    setTimeout(() => setCopiedSms(false), 2000);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (!isListening && Platform.OS === "android") {
      await startListener();
    }
    setTimeout(() => setRefreshing(false), 800);
  }, [isListening, startListener]);

  const renderOtpDigits = (otp: string) => {
    const digits = otp.split("").slice(0, 6);
    while (digits.length < 6) {
      digits.push("-");
    }
    return (
      <View style={styles.otpBoxesContainer}>
        {digits.map((digit, idx) => (
          <View key={idx} style={styles.otpBox}>
            <Text style={styles.otpDigitText}>{digit}</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <ScrollView
      style={styles.screenContainer}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3B82F6" />
      }
    >
      {/* Platform Banner if not Android */}
      {Platform.OS !== "android" && (
        <View style={styles.warningBanner}>
          <Ionicons name="warning-outline" size={20} color="#D97706" />
          <Text style={styles.warningBannerText}>
            SMS Retriever API is supported natively on Android devices.
          </Text>
        </View>
      )}

      {/* CARD 1: App Hash */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconCircleBlue}>
            <Ionicons name="key-outline" size={20} color="#2563EB" />
          </View>
          <View style={styles.cardHeaderTitleWrap}>
            <Text style={styles.cardTitle}>App Hash Code</Text>
            <Text style={styles.cardSubtitle}>
              Required at the end of incoming SMS for auto-retrieval
            </Text>
          </View>
        </View>

        <View style={styles.hashDisplayBox}>
          {hashLoading ? (
            <View style={styles.rowCenter}>
              <ActivityIndicator size="small" color="#2563EB" />
              <Text style={styles.loadingText}>Fetching 11-char hash...</Text>
            </View>
          ) : hashError ? (
            <Text style={styles.errorText}>Error fetching hash: {hashError}</Text>
          ) : (
            <View style={styles.hashTextRow}>
              <Text style={styles.hashText} selectable>
                {appHash || "Unavailable"}
              </Text>
            </View>
          )}
        </View>

        {/* Action Buttons for App Hash */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnOutline]}
            onPress={handleCopyHash}
            disabled={!appHash}
          >
            <Ionicons
              name={copiedHash ? "checkmark-outline" : "copy-outline"}
              size={16}
              color="#2563EB"
            />
            <Text style={styles.actionBtnOutlineText}>
              {copiedHash ? "Hash Copied!" : "Copy App Hash"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnPrimary]}
            onPress={handleCopySampleSms}
            disabled={!appHash}
          >
            <Ionicons
              name={copiedSms ? "checkmark-outline" : "chatbox-ellipses-outline"}
              size={16}
              color="#FFFFFF"
            />
            <Text style={styles.actionBtnPrimaryText}>
              {copiedSms ? "Sample Copied!" : "Copy Sample SMS"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Format Hint */}
        <View style={styles.formatHintBox}>
          <Text style={styles.formatHintTitle}>SMS Format Example:</Text>
          <Text style={styles.formatHintCode}>{sampleSmsText}</Text>
        </View>
      </View>

      {/* CARD 2: SMS Retrieval Process Status */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.iconCircle,
              isListening ? styles.iconCircleGreen : styles.iconCircleRed,
            ]}
          >
            <Ionicons
              name={isListening ? "radio-outline" : "radio-button-off-outline"}
              size={20}
              color={isListening ? "#059669" : "#DC2626"}
            />
          </View>
          <View style={styles.cardHeaderTitleWrap}>
            <Text style={styles.cardTitle}>SMS Retrieval Process</Text>
            <Text style={styles.cardSubtitle}>Listens for Android SMS Retriever broadcast</Text>
          </View>
        </View>

        {/* Live Status Badge */}
        <View style={styles.statusBadgeRow}>
          <View
            style={[
              styles.statusBadge,
              isListening ? styles.statusBadgeActive : styles.statusBadgeInactive,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                isListening ? styles.statusDotActive : styles.statusDotInactive,
              ]}
            />
            <Text
              style={[
                styles.statusBadgeText,
                isListening ? styles.statusBadgeTextActive : styles.statusBadgeTextInactive,
              ]}
            >
              {isListening ? "PROCESS RUNNING (LISTENING)" : "PROCESS STOPPED (IDLE)"}
            </Text>
          </View>
        </View>

        {listenerError && (
          <View style={styles.errorAlertBox}>
            <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
            <Text style={styles.errorAlertText}>{listenerError}</Text>
          </View>
        )}

        {/* Listener Controls */}
        <View style={styles.buttonRow}>
          {!isListening ? (
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnSuccess, { flex: 1 }]}
              onPress={startListener}
            >
              <Ionicons name="play-outline" size={16} color="#FFFFFF" />
              <Text style={styles.actionBtnPrimaryText}>Start Listener</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnDanger, { flex: 1 }]}
              onPress={stopListener}
            >
              <Ionicons name="stop-outline" size={16} color="#FFFFFF" />
              <Text style={styles.actionBtnPrimaryText}>Stop Listener</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* CARD 3: Received SMS & Extracted OTP (30-second Timer) */}
      <View style={[styles.card, receivedOtp ? styles.cardHighlight : null]}>
        <View style={styles.cardHeader}>
          <View style={styles.iconCirclePurple}>
            <Ionicons name="mail-unread-outline" size={20} color="#7C3AED" />
          </View>
          <View style={styles.cardHeaderTitleWrap}>
            <Text style={styles.cardTitle}>Received SMS & OTP</Text>
            <Text style={styles.cardSubtitle}>Displays extracted OTP and text for 30 seconds</Text>
          </View>

          {isTimerActive && (
            <TouchableOpacity style={styles.clearBadgeBtn} onPress={clearReceived}>
              <Text style={styles.clearBadgeText}>Dismiss</Text>
            </TouchableOpacity>
          )}
        </View>

        {receivedOtp ? (
          <View style={styles.receivedContainer}>
            {/* Countdown Header */}
            <View style={styles.timerHeaderRow}>
              <Ionicons name="time-outline" size={18} color="#7C3AED" />
              <Text style={styles.timerHeaderText}>
                Auto-clearing in <Text style={styles.timerBold}>{timerSeconds}s</Text>
              </Text>
            </View>

            {/* Timer Progress Bar */}
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${(timerSeconds / 30) * 100}%` },
                ]}
              />
            </View>

            {/* Formatted OTP Digits */}
            <Text style={styles.sectionLabel}>EXTRACTED OTP</Text>
            {renderOtpDigits(receivedOtp)}

            {/* Raw Message Body */}
            <Text style={styles.sectionLabel}>RAW SMS CONTENT</Text>
            <View style={styles.rawMessageBox}>
              <Text style={styles.rawMessageText}>{receivedMessage}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.emptyStateContainer}>
            <Ionicons name="paper-plane-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyStateTitle}>Waiting for Incoming SMS...</Text>
            <Text style={styles.emptyStateSub}>
              Send an SMS containing a 6-digit code followed by{"\n"}
              <Text style={{ fontWeight: "700" }}>{appHash || "11CharAppHash"}</Text> from another mobile
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 36,
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    borderColor: "#FCD34D",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  warningBannerText: {
    flex: 1,
    fontSize: 13,
    color: "#92400E",
    fontWeight: "500",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHighlight: {
    borderColor: "#A78BFA",
    borderWidth: 1.5,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  cardHeaderTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  cardSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleBlue: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleGreen: {
    backgroundColor: "#ECFDF5",
  },
  iconCircleRed: {
    backgroundColor: "#FEF2F2",
  },
  iconCirclePurple: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F5F3FF",
    alignItems: "center",
    justifyContent: "center",
  },
  hashDisplayBox: {
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  hashTextRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  rowCenter: {
    flexDirection: "row",
    alignItems: "center",
  },
  hashText: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1E293B",
    letterSpacing: 2,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 13,
    color: "#64748B",
  },
  errorText: {
    fontSize: 13,
    color: "#DC2626",
    fontWeight: "500",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
  },
  actionBtnPrimary: {
    backgroundColor: "#2563EB",
  },
  actionBtnPrimaryText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 13,
  },
  actionBtnOutline: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  actionBtnOutlineText: {
    color: "#2563EB",
    fontWeight: "600",
    fontSize: 13,
  },
  actionBtnSuccess: {
    backgroundColor: "#059669",
  },
  actionBtnDanger: {
    backgroundColor: "#DC2626",
  },
  formatHintBox: {
    marginTop: 14,
    backgroundColor: "#F8FAFC",
    borderRadius: 8,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#3B82F6",
  },
  formatHintTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 2,
    textTransform: "uppercase",
  },
  formatHintCode: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1E293B",
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  statusBadgeRow: {
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 8,
  },
  statusBadgeActive: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
    borderWidth: 1,
  },
  statusBadgeInactive: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotActive: {
    backgroundColor: "#10B981",
  },
  statusDotInactive: {
    backgroundColor: "#EF4444",
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  statusBadgeTextActive: {
    color: "#047857",
  },
  statusBadgeTextInactive: {
    color: "#B91C1C",
  },
  errorAlertBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    gap: 8,
  },
  errorAlertText: {
    fontSize: 12,
    color: "#991B1B",
    flex: 1,
  },
  receivedContainer: {
    marginTop: 4,
  },
  timerHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 6,
  },
  timerHeaderText: {
    fontSize: 13,
    color: "#6D28D9",
    fontWeight: "500",
  },
  timerBold: {
    fontWeight: "800",
    color: "#7C3AED",
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: "#EDE9FE",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 16,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#7C3AED",
    borderRadius: 3,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  otpBoxesContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  otpBox: {
    width: 44,
    height: 52,
    borderRadius: 10,
    backgroundColor: "#F5F3FF",
    borderWidth: 1.5,
    borderColor: "#DDD6FE",
    alignItems: "center",
    justifyContent: "center",
  },
  otpDigitText: {
    fontSize: 24,
    fontWeight: "800",
    color: "#5B21B6",
  },
  rawMessageBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  rawMessageText: {
    fontSize: 13,
    color: "#334155",
    lineHeight: 18,
  },
  emptyStateContainer: {
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyStateTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#475569",
    marginTop: 10,
  },
  emptyStateSub: {
    fontSize: 12,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 4,
    lineHeight: 18,
  },
  clearBadgeBtn: {
    backgroundColor: "#F1F5F9",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  clearBadgeText: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
});
