import { Linking, Alert, Clipboard } from 'react-native';

/**
 * 외부 링크를 열고 실패 시 링크 복사 안내를 제공
 * @param url 열고자 하는 URL
 * @param fallbackMessage 실패 시 표시할 메시지
 */
export async function openExternalLink(url: string, fallbackMessage?: string): Promise<void> {
  try {
    const canOpen = await Linking.canOpenURL(url);
    
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      throw new Error('Cannot open URL');
    }
  } catch (error) {
    // 링크 열기 실패 시 클립보드에 복사하고 안내 메시지 표시
    try {
      await Clipboard.setString(url);
      Alert.alert(
        '링크 복사됨',
        fallbackMessage || `링크를 클립보드에 복사했습니다.\n\n${url}`,
        [{ text: '확인' }]
      );
    } catch (clipboardError) {
      Alert.alert(
        '오류',
        '링크를 열 수 없습니다. 수동으로 복사해주세요.',
        [{ text: '확인' }]
      );
    }
  }
}

/**
 * 원문 제출하기 링크 열기
 * @param applyUrl 신청 URL (우선순위)
 * @param sourceUrl 원문 URL (대체)
 */
export async function openOriginalSubmissionLink(applyUrl?: string, sourceUrl?: string): Promise<void> {
  const url = applyUrl || sourceUrl;
  
  if (!url) {
    Alert.alert('오류', '제출 링크를 찾을 수 없습니다.');
    return;
  }
  
  await openExternalLink(
    url,
    '원문 제출 페이지로 이동할 수 없습니다. 링크를 복사하여 브라우저에서 직접 접속해주세요.'
  );
}
