// components/CommentsSection.js
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';

import {
  addComment,
  deleteComment,
  fetchComments,
  toggleLikeComment,
} from '../services/commentService';
import { moderateScale, verticalScale } from '../utils/responsive';

const CommentsSection = ({ day, testament }) => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [inputText, setInputText] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [likingId, setLikingId] = useState(null);
  const [replyTo, setReplyTo] = useState(null);

  const completionKey = `${testament}_${day}`;

  const loadComments = useCallback(async () => {
    try {
      setLoading(true);
      const list = await fetchComments(completionKey);
      setComments(Array.isArray(list) ? list : []);
    } catch (error) {
      console.log('Error loading comments:', JSON.stringify(error));
    } finally {
      setLoading(false);
    }
  }, [completionKey]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const nestedComments = useMemo(() => {
    const byId = new Map();
    comments.forEach((c) => {
      byId.set(String(c._id), { ...c, replies: [] });
    });

    const roots = [];
    byId.forEach((c) => {
      if (c.parentId) {
        const parent = byId.get(String(c.parentId));
        if (parent) parent.replies.push(c);
        else roots.push(c);
      } else {
        roots.push(c);
      }
    });

    const sortFn = (a, b) =>
      new Date(a.createdAt || 0) - new Date(b.createdAt || 0);

    roots.sort(sortFn);
    roots.forEach((r) => r.replies.sort(sortFn));

    return roots;
  }, [comments]);

  const requireAuthForAction = (actionKey = 'use_feature') => {
    if (!user) {
      Alert.alert(
        t('signin_required'),
        t('signin_to_action').replace('{action}', t(actionKey)),
        [
          { text: t('cancel'), style: 'cancel' },
          {
            text: t('go_to_login'),
            onPress: () => router.push('/login'),
          },
        ]
      );
      return false;
    }
    return true;
  };

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text) return;

    if (!requireAuthForAction(replyTo ? 'reply' : 'write_comment')) return;

    try {
      setSending(true);
      const newComment = await addComment(
        completionKey,
        text,
        replyTo ? replyTo._id : null
      );
      if (newComment) {
        setComments((prev) => [newComment, ...prev]);
        setInputText('');
        setReplyTo(null);
        Keyboard.dismiss();
      }
    } catch (error) {
      console.log('Add comment error:', error);
      Alert.alert(t('error'), t('post_comment_fail'));
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (commentId) => {
    Alert.alert(t('delete_comment_q'), t('delete_comment_desc'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            setDeletingId(commentId);
            await deleteComment(commentId);
            setComments((prev) =>
              prev.filter(
                (c) =>
                  String(c._id) !== String(commentId) &&
                  String(c.parentId) !== String(commentId)
              )
            );
          } catch (error) {
            console.log('Delete comment error:', error);
            Alert.alert(t('error'), t('delete_comment_fail'));
          } finally {
            setDeletingId(null);
          }
        },
      },
    ]);
  };

  const handleToggleLike = async (commentId) => {
    if (!requireAuthForAction('like_comments')) return;

    try {
      setLikingId(commentId);
      const res = await toggleLikeComment(commentId);

      if (res && res.success) {
        setComments((prev) =>
          prev.map((c) =>
            String(c._id) === String(commentId)
              ? {
                  ...c,
                  likesCount: res.likesCount,
                  likedByCurrentUser: res.liked,
                }
              : c
          )
        );
      }
    } catch (error) {
      console.log('Like comment error:', error);
    } finally {
      setLikingId(null);
    }
  };

  const startReply = (comment) => {
    if (!requireAuthForAction('reply')) return;
    setReplyTo(comment);
  };

  const cancelReply = () => setReplyTo(null);

  const renderComment = (item, level = 0) => {
    const isOwner =
      user && item.user && String(item.user.id) === String(user.id);

    const displayName =
      item.user?.name ||
      item.user?.email ||
      t('user');

    const initials = displayName.trim()[0]?.toUpperCase() || 'U';

    const createdLabel = item.createdAt
      ? new Date(item.createdAt).toLocaleString()
      : '';

    const liked = item.likedByCurrentUser;
    const likesCount = item.likesCount || 0;
    const avatarUrl = item.user?.avatar || null;

    return (
      <View
        key={String(item._id)}
        style={[
          styles.commentRow,
          level > 0 && { marginLeft: moderateScale(32) },
        ]}
      >
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
        ) : (
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial} allowFontScaling={false}>
              {initials}
            </Text>
          </View>
        )}

        <View style={{ flex: 1 }}>
          <View style={styles.commentHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text
                style={styles.commentAuthor}
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {displayName}
              </Text>
              {!!createdLabel && (
                <Text
                  style={styles.commentDate}
                  allowFontScaling={false}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {createdLabel}
                </Text>
              )}
            </View>

            {isOwner && (
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDelete(item._id)}
                disabled={deletingId === item._id}
              >
                {deletingId === item._id ? (
                  <ActivityIndicator size="small" color={theme.colors.danger} />
                ) : (
                  <Ionicons
                    name="trash-outline"
                    size={moderateScale(14)}
                    color={theme.colors.danger}
                  />
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Comment text: keep font scaling ON for accessibility */}
          <Text style={styles.commentText}>{item.text}</Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleToggleLike(item._id)}
              disabled={likingId === item._id}
            >
              <Ionicons
                name={liked ? 'heart' : 'heart-outline'}
                size={moderateScale(14)}
                color={liked ? theme.colors.danger : theme.colors.mutedText}
              />
              <Text
                style={[
                  styles.actionText,
                  liked && { color: theme.colors.danger, fontWeight: '600' },
                ]}
                allowFontScaling={false}
              >
                {liked ? t('liked') : t('like')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => startReply(item)}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={moderateScale(14)}
                color={theme.colors.mutedText}
              />
              <Text style={styles.actionText} allowFontScaling={false}>
                {t('reply')}
              </Text>
            </TouchableOpacity>

            {likesCount > 0 && (
              <Text
                style={styles.likesCountText}
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {likesCount}{' '}
                {likesCount === 1 ? t('like_singular') : t('like_plural')}
              </Text>
            )}
          </View>

          {Array.isArray(item.replies) && item.replies.length > 0 && (
            <View style={styles.repliesContainer}>
              {item.replies.map((reply) => renderComment(reply, level + 1))}
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderRootItem = ({ item }) => renderComment(item, 0);
  const totalComments = comments.length;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text
          style={styles.title}
          allowFontScaling={false}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {t('comments')}
        </Text>
        <Text
          style={styles.count}
          allowFontScaling={false}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {totalComments}{' '}
          {totalComments === 1 ? t('comment_singular') : t('comment_plural')}
        </Text>
      </View>

      <View style={styles.inputWrapper}>
        {replyTo && (
          <View style={styles.replyBanner}>
            <Text
              style={styles.replyBannerText}
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              ellipsizeMode="tail"
            >
              {t('replying_to')
                .replace(
                  '{name}',
                  replyTo.user?.name || replyTo.user?.email || t('user')
                )
                .replace('{text}', replyTo.text)}
            </Text>
            <TouchableOpacity onPress={cancelReply}>
              <Ionicons
                name="close-circle"
                size={moderateScale(18)}
                color={theme.colors.mutedText}
              />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder={
              user ? t('write_comment_placeholder') : t('signin_to_comment')
            }
            placeholderTextColor={theme.colors.mutedText}
            value={inputText}
            onChangeText={setInputText}
            editable={!!user && !sending}
            multiline
          />

          <TouchableOpacity
            style={[
              styles.sendButton,
              (!inputText.trim() || !user || sending) &&
                styles.sendButtonDisabled,
            ]}
            onPress={handleSend}
            disabled={!inputText.trim() || !user || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons
                name="send"
                size={moderateScale(16)}
                color="#ffffff"
              />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.colors.primary} />
          <Text
            style={styles.loadingText}
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {t('loading_comments')}
          </Text>
        </View>
      ) : nestedComments.length === 0 ? (
        <Text
          style={styles.emptyText}
          allowFontScaling={false}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {t('no_comments_yet')}
        </Text>
      ) : (
        <FlatList
          data={nestedComments}
          keyExtractor={(item) => String(item._id)}
          renderItem={renderRootItem}
          scrollEnabled={false}
          contentContainerStyle={{ paddingTop: verticalScale(8) }}
        />
      )}
    </View>
  );
};

export default memo(CommentsSection);

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      marginTop: verticalScale(24),
      padding: moderateScale(12),
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(12),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: verticalScale(8),
    },
    title: {
      fontSize: moderateScale(16),
      fontWeight: '700',
      color: theme.colors.text,
    },
    count: {
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
    },
    inputWrapper: {
      marginBottom: verticalScale(8),
    },
    replyBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: verticalScale(6),
      paddingHorizontal: moderateScale(10),
      paddingVertical: verticalScale(4),
      borderRadius: moderateScale(8),
      backgroundColor: theme.isDark ? '#0E1730' : '#eff6ff',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    replyBannerText: {
      flex: 1,
      fontSize: moderateScale(12),
      color: theme.isDark ? theme.colors.text : '#1d4ed8',
      marginRight: moderateScale(8),
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
    },
    input: {
      flex: 1,
      minHeight: verticalScale(36),
      maxHeight: verticalScale(100),
      paddingHorizontal: moderateScale(10),
      paddingVertical: verticalScale(8),
      fontSize: moderateScale(14),
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      borderRadius: moderateScale(8),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    sendButton: {
      marginLeft: moderateScale(8),
      paddingVertical: verticalScale(8),
      paddingHorizontal: moderateScale(10),
      borderRadius: moderateScale(999),
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendButtonDisabled: {
      opacity: 0.5,
    },
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: verticalScale(4),
    },
    loadingText: {
      marginLeft: moderateScale(8),
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
    },
    emptyText: {
      marginTop: verticalScale(4),
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
    },
    commentRow: {
      flexDirection: 'row',
      marginBottom: verticalScale(10),
    },
    avatarImage: {
      width: moderateScale(32),
      height: moderateScale(32),
      borderRadius: moderateScale(16),
      marginRight: moderateScale(10),
      backgroundColor: theme.colors.border,
    },
    avatarCircle: {
      width: moderateScale(32),
      height: moderateScale(32),
      borderRadius: moderateScale(16),
      backgroundColor: theme.isDark ? '#0E1730' : '#e0f2fe',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: moderateScale(10),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    avatarInitial: {
      fontSize: moderateScale(14),
      fontWeight: '700',
      color: theme.colors.text,
    },
    commentHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    commentAuthor: {
      fontSize: moderateScale(13),
      fontWeight: '600',
      color: theme.colors.text,
    },
    commentDate: {
      fontSize: moderateScale(10),
      color: theme.colors.mutedText,
    },
    commentText: {
      marginTop: verticalScale(2),
      fontSize: moderateScale(13),
      color: theme.colors.text,
    },
    deleteButton: {
      marginLeft: moderateScale(6),
      padding: moderateScale(4),
    },
    actionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: verticalScale(4),
      gap: moderateScale(8),
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: moderateScale(4),
    },
    actionText: {
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
    },
    likesCountText: {
      fontSize: moderateScale(11),
      color: theme.colors.mutedText,
      marginLeft: moderateScale(4),
    },
    repliesContainer: {
      marginTop: verticalScale(6),
    },
  });
