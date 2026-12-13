declare namespace Api {
  /** backend api module: "user/profile" (rongsoft) */
  namespace Profile {
    type Profile = {
      userId: number;
      userName: string;
      nickName: string | null;
      userGender: string | null;
      userPhone: string | null;
      userEmail: string | null;
      avatar: string | null;
      roleNames: string[];
      createTime: string;
    };

    type ProfileEdit = {
      nickName: string;
      userGender: string | null;
      userPhone: string;
      userEmail: string;
    };
  }
}
