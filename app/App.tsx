import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { StatusBanner } from './src/components/StatusBanner';
import { HomeScreen } from './src/components/HomeScreen';
import { ProgressTab } from './src/components/ProgressTab';
import { getNotices } from './src/services/api';
import PushNotificationService from './src/services/pushNotifications';
import * as Notifications from 'expo-notifications';

export default function App() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotices();
    initializePushNotifications();
  }, []);

  const loadNotices = async () => {
    try {
      const noticesData = await getNotices();
      setNotices(noticesData);
    } catch (error) {
      console.error('Failed to load notices:', error);
    } finally {
      setLoading(false);
    }
  };

  const initializePushNotifications = async () => {
    try {
      const pushService = PushNotificationService.getInstance();
      
      // FCM 토큰 획득 및 등록
      await pushService.registerToken();
      
      // 알림 수신 리스너 설정
      pushService.addNotificationListener((notification) => {
        console.log('Notification received:', notification);
        Alert.alert(
          notification.request.content.title || '알림',
          notification.request.content.body || '',
          [{ text: '확인' }]
        );
      });

      // 알림 응답 리스너 설정
      pushService.addNotificationResponseListener((response) => {
        console.log('Notification response:', response);
        // 알림 클릭 시 처리 로직
      });

    } catch (error) {
      console.error('Failed to initialize push notifications:', error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      <StatusBanner />
      <ScrollView style={styles.content}>
        <HomeScreen />
        <ProgressTab notices={notices} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
  },
});
