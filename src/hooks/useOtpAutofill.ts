import { useGetHash, useOtpListener } from "@avasapp/react-native-otp-autofill";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

export interface UseOtpAutofillReturn {
  appHash: string | null;
  hashLoading: boolean;
  hashError: string | null;
  isListening: boolean;
  receivedOtp: string | null;
  receivedMessage: string | null;
  listenerError: string | null;
  timerSeconds: number;
  isTimerActive: boolean;
  startListener: () => Promise<void>;
  stopListener: () => void;
  clearReceived: () => void;
}

const TIMER_DURATION_SECONDS = 30;

/**
 * Hook for Android SMS Retriever OTP auto-fill.
 * Retrieves App Hash, manages SMS listener, parses 6-digit OTP,
 * and maintains a 30-second countdown timer for received message display.
 */
export const useOtpAutofill = (): UseOtpAutofillReturn => {
  const hasStartedRef = useRef<boolean>(false);
  const isManuallyStoppedRef = useRef<boolean>(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [receivedOtp, setReceivedOtp] = useState<string | null>(null);
  const [receivedMessage, setReceivedMessage] = useState<string | null>(null);
  const [listenerError, setListenerError] = useState<string | null>(null);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [isTimerActive, setIsTimerActive] = useState<boolean>(false);

  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Retrieve 11-character app hash for SMS retriever
  const {
    hash: appHash,
    loading: hashLoading,
    error: rawHashError,
  } = useGetHash();

  const hashError = rawHashError
    ? typeof rawHashError === "string"
      ? rawHashError
      : (rawHashError as Error).message || "Error fetching hash"
    : null;

  useEffect(() => {
    if (appHash) {
      console.log("[useOtpAutofill] App hash retrieved:", appHash);
    }
  }, [appHash]);

  const clearTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setIsTimerActive(false);
    setTimerSeconds(0);
  }, []);

  const clearReceived = useCallback(() => {
    clearTimer();
    setReceivedOtp(null);
    setReceivedMessage(null);
  }, [clearTimer]);

  const start30SecTimer = useCallback(() => {
    clearTimer();
    setTimerSeconds(TIMER_DURATION_SECONDS);
    setIsTimerActive(true);

    timerIntervalRef.current = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
          }
          setIsTimerActive(false);
          setReceivedOtp(null);
          setReceivedMessage(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [clearTimer]);

  const extractOtpFromMessage = useCallback((message: string): string | null => {
    if (!message) return null;
    const match = message.match(/^\d{6}\b/) || message.match(/\b\d{6}\b/);
    return match ? match[0] : null;
  }, []);

  const handleOtpReceived = useCallback(
    (otp: string, message: string) => {
      console.log("[useOtpAutofill] SMS Received - OTP raw:", otp, "Message:", message);
      setListenerError(null);

      const otpRegex = /^\d{6}$/;
      let finalOtp: string | null = null;

      if (otpRegex.test(otp)) {
        finalOtp = otp;
      } else {
        finalOtp = extractOtpFromMessage(message);
      }

      setReceivedOtp(finalOtp || otp || "Unknown OTP");
      setReceivedMessage(message || "No message body");

      start30SecTimer();
    },
    [extractOtpFromMessage, start30SecTimer]
  );

  const handleTimeout = useCallback((message?: string) => {
    console.log("[useOtpAutofill] SMS Retriever timed out:", message);
    setListenerError("SMS Retriever timed out (5 minutes max)");
  }, []);

  const handleError = useCallback((error: string, code?: number) => {
    console.error("[useOtpAutofill] OTP listener error:", error, code);
    setListenerError(`Error [${code ?? 'N/A'}]: ${error}`);
  }, []);

  const {
    isListening,
    startListener: nativeStartListener,
    stopListener: nativeStopListener,
  } = useOtpListener({
    onOtpReceived: handleOtpReceived,
    onTimeout: handleTimeout,
    onError: handleError,
  });

  const startListener = useCallback(async () => {
    try {
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      isManuallyStoppedRef.current = false;
      setListenerError(null);
      await nativeStartListener();
      hasStartedRef.current = true;
      console.log("[useOtpAutofill] SMS listener started successfully");
    } catch (err: any) {
      console.error("[useOtpAutofill] Error starting listener:", err);
      setListenerError(err?.message || "Failed to start listener");
    }
  }, [nativeStartListener]);

  const stopListener = useCallback(() => {
    try {
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      isManuallyStoppedRef.current = true;
      nativeStopListener();
      hasStartedRef.current = false;
      console.log("[useOtpAutofill] SMS listener stopped manually");
    } catch (err: any) {
      console.error("[useOtpAutofill] Error stopping listener:", err);
    }
  }, [nativeStopListener]);

  // Auto-start listener on Android mount & auto-restart when stopped (unless manually stopped)
  useEffect(() => {
    if (Platform.OS !== "android") return;

    if (!isListening && !isManuallyStoppedRef.current) {
      console.log("[useOtpAutofill] Listener stopped or inactive. Scheduling auto-restart in 500ms...");
      restartTimerRef.current = setTimeout(() => {
        if (!isManuallyStoppedRef.current) {
          console.log("[useOtpAutofill] Auto-restarting SMS listener...");
          startListener();
        }
      }, 500);
    }

    return () => {
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
    };
  }, [isListening, startListener]);

  return {
    appHash: appHash ?? null,
    hashLoading,
    hashError: hashError ?? null,
    isListening,
    receivedOtp,
    receivedMessage,
    listenerError,
    timerSeconds,
    isTimerActive,
    startListener,
    stopListener,
    clearReceived,
  };
};
