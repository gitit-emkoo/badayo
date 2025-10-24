import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Button, Card, ProgressBar } from 'react-native-paper';
import { getUserDrafts } from '../services/api';
import { openOriginalSubmissionLink } from '../utils/linking';
import { sla } from '../sla/track';

interface Draft {
  id: string;
  noticeId: string;
  fields: Record<string, any>;
  progress: number;
  exportUrl?: string;
  exportedAt?: string;
}

interface Notice {
  id: string;
  title: string;
  applyUrl?: string;
  sourceUrl?: string;
}

interface ProgressTabProps {
  notices: Notice[];
}

export function ProgressTab({ notices }: ProgressTabProps) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserDrafts();
  }, []);

  const loadUserDrafts = async () => {
    try {
      setLoading(true);
      const userDrafts = await getUserDrafts();
      setDrafts(userDrafts);
      
      // SLA 이벤트 로깅: 사용자 초안 목록 조회
      sla.formSpecLoad('user_drafts_list', true);
    } catch (error) {
      console.error('Failed to load user drafts:', error);
      sla.formSpecLoad('user_drafts_list', false);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentExport = async (draft: Draft) => {
    try {
      // 문서 내보내기 API 호출
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/v1/documents/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer test-token', // 실제로는 Firebase Auth 토큰 사용
        },
        body: JSON.stringify({
          noticeId: draft.noticeId,
          format: 'docx'
        })
      });

      if (response.ok) {
        const result = await response.json();
        
        // SLA 이벤트 로깅: 문서 내보내기 성공
        sla.documentExport(true, Date.now() - Date.now());
        
        // 초안 목록 새로고침
        await loadUserDrafts();
        
        Alert.alert('성공', '문서가 성공적으로 생성되었습니다.');
      } else {
        throw new Error('Export failed');
      }
    } catch (error) {
      console.error('Document export failed:', error);
      
      // SLA 이벤트 로깅: 문서 내보내기 실패
      sla.documentExport(false, 0);
      
      Alert.alert('오류', '문서 내보내기에 실패했습니다.');
    }
  };

  const handleOriginalSubmission = async (draft: Draft) => {
    const notice = notices.find(n => n.id === draft.noticeId);
    if (!notice) {
      Alert.alert('오류', '공고 정보를 찾을 수 없습니다.');
      return;
    }

    await openOriginalSubmissionLink(notice.applyUrl, notice.sourceUrl);
  };

  const handleDraftSave = async (draft: Draft) => {
    try {
      // 초안 저장 API 호출
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/v1/forms/draft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer test-token', // 실제로는 Firebase Auth 토큰 사용
        },
        body: JSON.stringify({
          noticeId: draft.noticeId,
          fields: draft.fields,
          progress: draft.progress
        })
      });

      if (response.ok) {
        // SLA 이벤트 로깅: 초안 저장 성공
        sla.formDraftSave(true);
        
        await loadUserDrafts();
        Alert.alert('성공', '초안이 저장되었습니다.');
      } else {
        throw new Error('Save failed');
      }
    } catch (error) {
      console.error('Draft save failed:', error);
      
      // SLA 이벤트 로깅: 초안 저장 실패
      sla.formDraftSave(false);
      
      Alert.alert('오류', '초안 저장에 실패했습니다.');
    }
  };

  const renderCTA = (draft: Draft) => {
    const notice = notices.find(n => n.id === draft.noticeId);
    
    if (draft.progress < 100) {
      return (
        <View style={styles.ctaContainer}>
          <Button 
            mode="contained" 
            onPress={() => handleDraftSave(draft)}
            style={styles.ctaButton}
          >
            체크리스트 계속
          </Button>
          <Button 
            mode="outlined" 
            onPress={() => handleDraftSave(draft)}
            style={styles.ctaButton}
          >
            신청서 작성
          </Button>
        </View>
      );
    }
    
    if (draft.progress === 100 && !draft.exportUrl) {
      return (
        <Button 
          mode="contained" 
          onPress={() => handleDocumentExport(draft)}
          style={styles.ctaButton}
        >
          문서 내보내기
        </Button>
      );
    }
    
    if (draft.progress === 100 && draft.exportUrl) {
      return (
        <View style={styles.ctaContainer}>
          <Button 
            mode="contained" 
            onPress={() => handleOriginalSubmission(draft)}
            style={styles.ctaButton}
          >
            원문 제출하기
          </Button>
          <Button 
            mode="outlined" 
            onPress={() => {/* 체크리스트 보기 로직 */}}
            style={styles.ctaButton}
          >
            체크리스트 보기
          </Button>
        </View>
      );
    }
    
    return null;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>로딩 중...</Text>
      </View>
    );
  }

  if (drafts.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>진행 중인 신청이 없습니다.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>진행 중인 신청</Text>
      
      {drafts.map((draft) => {
        const notice = notices.find(n => n.id === draft.noticeId);
        
        return (
          <Card key={draft.id} style={styles.draftCard}>
            <Card.Content>
              <Text style={styles.draftTitle}>
                {notice?.title || '알 수 없는 공고'}
              </Text>
              
              <View style={styles.progressContainer}>
                <Text style={styles.progressText}>
                  진행률: {draft.progress}%
                </Text>
                <ProgressBar 
                  progress={draft.progress / 100} 
                  style={styles.progressBar}
                />
              </View>
              
              {draft.exportUrl && (
                <Text style={styles.exportInfo}>
                  문서 생성됨: {new Date(draft.exportedAt || '').toLocaleDateString()}
                </Text>
              )}
              
              {renderCTA(draft)}
            </Card.Content>
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginTop: 50,
  },
  draftCard: {
    marginBottom: 16,
  },
  draftTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressText: {
    fontSize: 14,
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
  },
  exportInfo: {
    fontSize: 12,
    color: '#666',
    marginBottom: 16,
  },
  ctaContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  ctaButton: {
    flex: 1,
  },
});
