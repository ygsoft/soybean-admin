declare namespace Api {
  /**
   * namespace Notify
   *
   * backend api module: "notify" / "systemManage/notices" (rongsoft)
   */
  namespace Notify {
    /** "0" draft, "1" published, "2" revoked */
    type NoticeStatus = '0' | '1' | '2';
    type NoticeScope = 'all' | 'role';

    type Unread = { notice: number; message: number; total: number };

    type Notice = {
      id: number;
      title: string;
      /** only in detail */
      content?: string;
      /** dict: notice_type */
      noticeType: string;
      /** dict: notice_level */
      noticeLevel: string;
      noticeScope: NoticeScope;
      roleIds?: number[];
      status: NoticeStatus;
      publishTime: string | null;
      expireTime: string | null;
      top: boolean;
      popup: boolean;
      readCount?: number;
      targetCount?: number;
      createBy: string;
      createTime: string;
      updateBy: string | null;
      updateTime: string | null;
    };

    type NoticeSearchParams = Common.CommonSearchParams & {
      keyword: string | null;
      noticeType: string | null;
      status: NoticeStatus | null;
    };

    type NoticeList = Common.PaginatingQueryRecord<Notice>;

    type NoticeEdit = {
      title: string;
      content: string;
      noticeType: string | null;
      noticeLevel: string | null;
      noticeScope: NoticeScope;
      roleIds: number[];
      /** yyyy-MM-dd HH:mm:ss */
      expireTime: string | null;
      top: boolean;
      popup: boolean;
    };

    type Reader = { userId: number; userName: string; nickName: string | null; readTime: string };

    type ReaderList = Common.PaginatingQueryRecord<Reader>;

    type MyNotice = {
      id: number;
      title: string;
      content?: string;
      noticeType: string;
      noticeLevel: string;
      top: boolean;
      publishTime: string;
      publisher: string;
      read: boolean;
    };

    type MyNoticeSearchParams = Common.CommonSearchParams & { onlyUnread: boolean | null };

    type MyNoticeList = Common.PaginatingQueryRecord<MyNotice>;

    type MyMessage = {
      id: number;
      title: string;
      content: string | null;
      /** dict: message_category */
      category: string;
      link: string | null;
      read: boolean;
      readTime: string | null;
      createTime: string;
    };

    type MyMessageSearchParams = Common.CommonSearchParams & { read: boolean | null; category: string | null };

    type MyMessageList = Common.PaginatingQueryRecord<MyMessage>;

    /** login popup: unread popup notices (with content) + unread security messages */
    type Popup = { notices: MyNotice[]; messages: MyMessage[] };
  }
}
