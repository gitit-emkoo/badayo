import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Linking } from 'react-native';
import { Card, Button, Title, Paragraph } from 'react-native-paper';
import { api } from '../services/api';

interface Notice {
  id: string;
  title: string;
  sourceOrg: string;
  sourceUrl: string;
  deadlineAt: string;
  status: string;
}

interface Draft {
  id: string;
  noticeId: string;
  progress: number;
  exportUrl?: string;
}

export const HomeScreen = () => {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // 공고 목록 조회
      const noticesRes = await api.get('/v1/notices');
      setNotices(noticesRes.data);

      // 사용자 초안 목록 조회 (실제로는 별도 API 필요)
      // 임시로 빈 배열로 설정
      setDrafts([]);
    } catch (error) {
      console.error('데이터 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentExport = async (noticeId: string) => {
    try {
      const response = await api.post('/v1/documents/export', {
        noticeId,
        format: 'docx'
      });
      
      // exportUrl을 초안에 저장 (실제로는 별도 API 필요)
      const exportUrl = response.data.url;
      
      // 원문 제출하기 버튼으로 변경
      Alert.alert(
        '문서 내보내기 완료',
        '문서가 생성되었습니다. 이제 원문 제출하기를 진행할 수 있습니다.',
        [
          { text: '원문 제출하기', onPress: () => handleExternalLink(noticeId) },
          { text: '취소', style: 'cancel' }
        ]
      );
    } catch (error) {
      Alert.alert('오류', '문서 내보내기에 실패했습니다.');
    }
  };

  const handleExternalLink = async (noticeId: string) => {
    try {
      // 공고 정보에서 sourceUrl 가져오기
      const notice = notices.find(n => n.id === noticeId);
      const url = notice?.sourceUrl || 'https://seoul.go.kr/support';
      
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        // 링크 복사 스낵바
        Alert.alert('링크 복사', `링크를 복사했습니다: ${url}`);
      }
    } catch (error) {
      Alert.alert('오류', '외부 링크를 열 수 없습니다.');
    }
  };

  const getCTAButton = (notice: Notice, draft?: Draft) => {
    if (draft?.exportUrl) {
      // exportUrl이 있으면 원문 제출하기
      return (
        <Button 
          mode="contained" 
          onPress={() => handleExternalLink(notice.id)}
          style={styles.primaryButton}
        >
          원문 제출하기
        </Button>
      );
    } else {
      // exportUrl이 없으면 문서 내보내기
      return (
        <Button 
          mode="contained" 
          onPress={() => handleDocumentExport(notice.id)}
          style={styles.primaryButton}
        >
          문서 내보내기
        </Button>
      );
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>로딩 중...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Title style={styles.title}>정부지원금 매칭</Title>
      
      {notices.map((notice) => {
        const draft = drafts.find(d => d.noticeId === notice.id);
        return (
          <Card key={notice.id} style={styles.card}>
            <Card.Content>
              <Title>{notice.title}</Title>
              <Paragraph>{notice.sourceOrg}</Paragraph>
              <Paragraph>마감일: {notice.deadlineAt}</Paragraph>
              {draft && (
                <Paragraph>진행률: {draft.progress}%</Paragraph>
              )}
            </Card.Content>
            <Card.Actions>
              {getCTAButton(notice, draft)}
            </Card.Actions>
          </Card>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  primaryButton: {
    backgroundColor: '#2196F3',
  },
});

