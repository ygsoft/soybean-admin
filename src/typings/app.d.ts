/** The global namespace for the app */
declare namespace App {
  /** Theme namespace */
  namespace Theme {
    type ColorPaletteNumber = import('@sa/color').ColorPaletteNumber;

    /** NaiveUI theme overrides that can be specified in preset */
    type NaiveUIThemeOverride = import('naive-ui').GlobalThemeOverrides;

    /** Theme setting */
    interface ThemeSetting {
      /** Theme scheme */
      themeScheme: UnionKey.ThemeScheme;
      /** grayscale mode */
      grayscale: boolean;
      /** colour weakness mode */
      colourWeakness: boolean;
      /** Whether to recommend color */
      recommendColor: boolean;
      /** Theme color */
      themeColor: string;
      /** Theme radius */
      themeRadius: number;
      /** Other color */
      otherColor: OtherColor;
      /** Whether info color is followed by the primary color */
      isInfoFollowPrimary: boolean;
      /** Layout */
      layout: {
        /** Layout mode */
        mode: UnionKey.ThemeLayoutMode;
        /** Scroll mode */
        scrollMode: UnionKey.ThemeScrollMode;
      };
      /** Page */
      page: {
        /** Whether to show the page transition */
        animate: boolean;
        /** Page animate mode */
        animateMode: UnionKey.ThemePageAnimateMode;
      };
      /** Header */
      header: {
        /** Header height */
        height: number;
        /** Header breadcrumb */
        breadcrumb: {
          /** Whether to show the breadcrumb */
          visible: boolean;
          /** Whether to show the breadcrumb icon */
          showIcon: boolean;
        };
        /** Multilingual */
        multilingual: {
          /** Whether to show the multilingual */
          visible: boolean;
        };
        globalSearch: {
          /** Whether to show the GlobalSearch */
          visible: boolean;
        };
      };
      /** Tab */
      tab: {
        /** Whether to show the tab */
        visible: boolean;
        /**
         * Whether to cache the tab
         *
         * If cache, the tabs will get from the local storage when the page is refreshed
         */
        cache: boolean;
        /** Tab height */
        height: number;
        /** Tab mode */
        mode: UnionKey.ThemeTabMode;
        /** Whether to close tab by middle click */
        closeTabByMiddleClick: boolean;
      };
      /** Fixed header and tab */
      fixedHeaderAndTab: boolean;
      /** Sider */
      sider: {
        /** Inverted sider */
        inverted: boolean;
        /** Sider width */
        width: number;
        /** Collapsed sider width */
        collapsedWidth: number;
        /** Sider width when the layout is 'vertical-mix', 'top-hybrid-sidebar-first', or 'top-hybrid-header-first' */
        mixWidth: number;
        /**
         * Collapsed sider width when the layout is 'vertical-mix', 'top-hybrid-sidebar-first', or
         * 'top-hybrid-header-first'
         */
        mixCollapsedWidth: number;
        /** Child menu width when the layout is 'vertical-mix', 'top-hybrid-sidebar-first', or 'top-hybrid-header-first' */
        mixChildMenuWidth: number;
        /** Whether to auto select the first submenu */
        autoSelectFirstMenu: boolean;
      };
      /** Footer */
      footer: {
        /** Whether to show the footer */
        visible: boolean;
        /** Whether fixed the footer */
        fixed: boolean;
        /** Footer height */
        height: number;
        /**
         * Whether float the footer to the right when the layout is 'top-hybrid-sidebar-first' or
         * 'top-hybrid-header-first'
         */
        right: boolean;
      };
      /** Watermark */
      watermark: {
        /** Whether to show the watermark */
        visible: boolean;
        /** Watermark text */
        text: string;
        /** Whether to use user name as watermark text */
        enableUserName: boolean;
        /** Whether to use current time as watermark text */
        enableTime: boolean;
        /** Time format for watermark text */
        timeFormat: string;
      };
      /** define some theme settings tokens, will transform to css variables */
      tokens: {
        light: ThemeSettingToken;
        dark?: {
          [K in keyof ThemeSettingToken]?: Partial<ThemeSettingToken[K]>;
        };
      };
    }

    interface OtherColor {
      info: string;
      success: string;
      warning: string;
      error: string;
    }

    interface ThemeColor extends OtherColor {
      primary: string;
    }

    type ThemeColorKey = keyof ThemeColor;

    type ThemePaletteColor = {
      [key in ThemeColorKey | `${ThemeColorKey}-${ColorPaletteNumber}`]: string;
    };

    type BaseToken = Record<string, Record<string, string>>;

    interface ThemeSettingTokenColor {
      /** the progress bar color, if not set, will use the primary color */
      nprogress?: string;
      container: string;
      layout: string;
      inverted: string;
      'base-text': string;
    }

    interface ThemeSettingTokenBoxShadow {
      header: string;
      sider: string;
      tab: string;
    }

    interface ThemeSettingToken {
      colors: ThemeSettingTokenColor;
      boxShadow: ThemeSettingTokenBoxShadow;
    }

    type ThemeTokenColor = ThemePaletteColor & ThemeSettingTokenColor;

    /** Theme token CSS variables */
    type ThemeTokenCSSVars = {
      colors: ThemeTokenColor & { [key: string]: string };
      boxShadow: ThemeSettingTokenBoxShadow & { [key: string]: string };
    };
  }

  /** Global namespace */
  namespace Global {
    type VNode = import('vue').VNode;
    type RouteLocationNormalizedLoaded = import('vue-router').RouteLocationNormalizedLoaded;
    type RouteKey = import('@elegant-router/types').RouteKey;
    type RouteMap = import('@elegant-router/types').RouteMap;
    type RoutePath = import('@elegant-router/types').RoutePath;
    type LastLevelRouteKey = import('@elegant-router/types').LastLevelRouteKey;

    /** The router push options */
    type RouterPushOptions = {
      query?: Record<string, string>;
      params?: Record<string, string>;
      force?: boolean;
    };

    /** The global header props */
    interface HeaderProps {
      /** Whether to show the logo */
      showLogo?: boolean;
      /** Whether to show the menu toggler */
      showMenuToggler?: boolean;
      /** Whether to show the menu */
      showMenu?: boolean;
    }

    /** The global menu */
    type Menu = {
      /**
       * The menu key
       *
       * Equal to the route key
       */
      key: string;
      /** The menu label */
      label: string;
      /** The menu i18n key */
      i18nKey?: I18n.I18nKey | null;
      /** The route key */
      routeKey: RouteKey;
      /** The route path */
      routePath: RoutePath;
      /** The menu icon */
      icon?: () => VNode;
      /** The menu children */
      children?: Menu[];
    };

    type Breadcrumb = Omit<Menu, 'children'> & {
      options?: Breadcrumb[];
    };

    /** Tab route */
    type TabRoute = Pick<RouteLocationNormalizedLoaded, 'name' | 'path' | 'meta'> &
      Partial<Pick<RouteLocationNormalizedLoaded, 'fullPath' | 'query' | 'matched'>>;

    /** The global tab */
    type Tab = {
      /** The tab id */
      id: string;
      /** The tab label */
      label: string;
      /**
       * The new tab label
       *
       * If set, the tab label will be replaced by this value
       */
      newLabel?: string;
      /**
       * The old tab label
       *
       * when reset the tab label, the tab label will be replaced by this value
       */
      oldLabel?: string;
      /** The tab route key */
      routeKey: LastLevelRouteKey;
      /** The tab route path */
      routePath: RouteMap[LastLevelRouteKey];
      /** The tab route full path */
      fullPath: string;
      /** The tab fixed index */
      fixedIndex?: number | null;
      /**
       * Tab icon
       *
       * Iconify icon
       */
      icon?: string;
      /**
       * Tab local icon
       *
       * Local icon
       */
      localIcon?: string;
      /** I18n key */
      i18nKey?: I18n.I18nKey | null;
    };

    /** Form rule */
    type FormRule = import('naive-ui').FormItemRule;

    /** The global dropdown key */
    type DropdownKey = 'closeCurrent' | 'closeOther' | 'closeLeft' | 'closeRight' | 'closeAll' | 'pin' | 'unpin';
  }

  /**
   * I18n namespace
   *
   * Locales type
   */
  namespace I18n {
    type RouteKey = import('@elegant-router/types').RouteKey;

    type LangType = 'en-US' | 'zh-CN';

    type LangOption = {
      label: string;
      key: LangType;
    };

    type I18nRouteKey = Exclude<RouteKey, 'root' | 'not-found'>;

    type FormMsg = {
      required: string;
      invalid: string;
    };

    type Schema = {
      system: {
        title: string;
        updateTitle: string;
        updateContent: string;
        updateConfirm: string;
        updateCancel: string;
      };
      common: {
        action: string;
        add: string;
        addSuccess: string;
        backToHome: string;
        batchDelete: string;
        cancel: string;
        close: string;
        check: string;
        selectAll: string;
        expandColumn: string;
        columnSetting: string;
        config: string;
        confirm: string;
        delete: string;
        deleteSuccess: string;
        confirmDelete: string;
        edit: string;
        warning: string;
        error: string;
        index: string;
        keywordSearch: string;
        logout: string;
        logoutConfirm: string;
        lookForward: string;
        modify: string;
        modifySuccess: string;
        noData: string;
        operate: string;
        pleaseCheckValue: string;
        refresh: string;
        reset: string;
        search: string;
        switch: string;
        tip: string;
        trigger: string;
        update: string;
        updateSuccess: string;
        userCenter: string;
        yesOrNo: {
          yes: string;
          no: string;
        };
      };
      request: {
        logout: string;
        logoutMsg: string;
        logoutWithModal: string;
        logoutWithModalMsg: string;
        refreshToken: string;
        tokenExpired: string;
      };
      theme: {
        themeDrawerTitle: string;
        tabs: {
          appearance: string;
          layout: string;
          general: string;
          preset: string;
        };
        appearance: {
          themeSchema: { title: string } & Record<UnionKey.ThemeScheme, string>;
          grayscale: string;
          colourWeakness: string;
          themeColor: {
            title: string;
            followPrimary: string;
          } & Record<Theme.ThemeColorKey, string>;
          recommendColor: string;
          recommendColorDesc: string;
          themeRadius: {
            title: string;
          };
          preset: {
            title: string;
            apply: string;
            applySuccess: string;
            [key: string]:
              | {
                  name: string;
                  desc: string;
                }
              | string;
          };
        };
        layout: {
          layoutMode: { title: string } & Record<UnionKey.ThemeLayoutMode, string> & {
              [K in `${UnionKey.ThemeLayoutMode}_detail`]: string;
            };
          tab: {
            title: string;
            visible: string;
            cache: string;
            cacheTip: string;
            height: string;
            mode: { title: string } & Record<UnionKey.ThemeTabMode, string>;
            closeByMiddleClick: string;
            closeByMiddleClickTip: string;
          };
          header: {
            title: string;
            height: string;
            breadcrumb: {
              visible: string;
              showIcon: string;
            };
          };
          sider: {
            title: string;
            inverted: string;
            width: string;
            collapsedWidth: string;
            mixWidth: string;
            mixCollapsedWidth: string;
            mixChildMenuWidth: string;
            autoSelectFirstMenu: string;
            autoSelectFirstMenuTip: string;
          };
          footer: {
            title: string;
            visible: string;
            fixed: string;
            height: string;
            right: string;
          };
          content: {
            title: string;
            scrollMode: { title: string; tip: string } & Record<UnionKey.ThemeScrollMode, string>;
            page: {
              animate: string;
              mode: { title: string } & Record<UnionKey.ThemePageAnimateMode, string>;
            };
            fixedHeaderAndTab: string;
          };
        };
        general: {
          title: string;
          watermark: {
            title: string;
            visible: string;
            text: string;
            enableUserName: string;
            enableTime: string;
            timeFormat: string;
          };
          multilingual: {
            title: string;
            visible: string;
          };
          globalSearch: {
            title: string;
            visible: string;
          };
        };
        configOperation: {
          copyConfig: string;
          copySuccessMsg: string;
          resetConfig: string;
          resetSuccessMsg: string;
        };
      };
      route: Record<I18nRouteKey, string>;
      page: {
        login: {
          common: {
            loginOrRegister: string;
            userNamePlaceholder: string;
            phonePlaceholder: string;
            codePlaceholder: string;
            passwordPlaceholder: string;
            confirmPasswordPlaceholder: string;
            codeLogin: string;
            confirm: string;
            back: string;
            validateSuccess: string;
            loginSuccess: string;
            welcomeBack: string;
          };
          pwdLogin: {
            captchaPlaceholder: string;
            captchaRefresh: string;
            title: string;
            rememberMe: string;
            forgetPassword: string;
            register: string;
            otherAccountLogin: string;
            otherLoginMode: string;
            superAdmin: string;
            admin: string;
            user: string;
          };
          codeLogin: {
            title: string;
            getCode: string;
            reGetCode: string;
            sendCodeSuccess: string;
            imageCodePlaceholder: string;
          };
          register: {
            title: string;
            agreement: string;
            protocol: string;
            policy: string;
          };
          resetPwd: {
            title: string;
          };
          bindWeChat: {
            title: string;
          };
        };
        home: {
          branchDesc: string;
          greeting: string;
          weatherDesc: string;
          projectCount: string;
          todo: string;
          message: string;
          downloadCount: string;
          registerCount: string;
          schedule: string;
          study: string;
          work: string;
          rest: string;
          entertainment: string;
          visitCount: string;
          turnover: string;
          dealCount: string;
          projectNews: {
            title: string;
            moreNews: string;
            desc1: string;
            desc2: string;
            desc3: string;
            desc4: string;
            desc5: string;
          };
          creativity: string;
        };
        manage: {
          enabled: string;
          disabled: string;
          all: string;
          status: string;
          createTime: string;
          save: string;
          saveSuccess: string;
        };
        manageUser: {
          locked: string;
          unlock: string;
          unlockSuccess: string;
          dept: string;
          posts: string;
          selectDept: string;
          selectPosts: string;
          allDepts: string;
          deptSearch: string;
          title: string;
          userName: string;
          nickName: string;
          gender: string;
          phone: string;
          email: string;
          roles: string;
          password: string;
          resetPwd: string;
          addUser: string;
          editUser: string;
          formUserName: string;
          loginName: string;
          rulePassword: string;
          passwordPlaceholder: string;
          selectRoles: string;
          resetPwdSuccess: string;
          newPasswordPlaceholder: string;
          deleteConfirm: string;
          batchDeleteConfirm: string;
          resetPwdTitle: string;
        };
        manageRole: {
          dataScope: string;
          dataScopeCol: string;
          dataScopeTitle: string;
          customDepts: string;
          expandAll: string;
          checkAll: string;
          uncheckAll: string;
          customTip: string;
          scopeTip: string;
          selectDepts: string;
          dataScopeSaved: string;
          title: string;
          roleName: string;
          roleCode: string;
          roleDesc: string;
          roleDescPlaceholder: string;
          assignPermission: string;
          addRole: string;
          editRole: string;
          formRoleName: string;
          formRoleCode: string;
          roleNameExample: string;
          roleCodeExample: string;
          permissionSaved: string;
          deleteConfirm: string;
          batchDeleteConfirm: string;
          assignPermissionTitle: string;
        };
        manageMenu: {
          typeDir: string;
          typeMenu: string;
          typeButton: string;
          localIcon: string;
          layoutBase: string;
          layoutBlank: string;
          formMenuName: string;
          formButtonCode: string;
          formRouteName: string;
          formRoutePath: string;
          root: string;
          selectPage: string;
          saveSuccess: string;
          name: string;
          type: string;
          icon: string;
          routeName: string;
          routePath: string;
          componentOrCode: string;
          orderNum: string;
          addButton: string;
          addChild: string;
          title: string;
          addMenu: string;
          editMenu: string;
          menuType: string;
          parent: string;
          selectParent: string;
          namePlaceholder: string;
          buttonCode: string;
          buttonCodePlaceholder: string;
          layout: string;
          page: string;
          pagePlaceholder: string;
          routeNamePlaceholder: string;
          routePathPlaceholder: string;
          i18nKey: string;
          i18nKeyPlaceholder: string;
          iconType: string;
          iconPlaceholder: string;
          activeMenu: string;
          activeMenuPlaceholder: string;
          href: string;
          fixedIndexInTab: string;
          keepAlive: string;
          hideInMenu: string;
          multiTab: string;
          constant: string;
          deleteConfirm: string;
        };
        online: {
          title: string;
          keyword: string;
          keywordPlaceholder: string;
          userName: string;
          nickName: string;
          ip: string;
          browser: string;
          os: string;
          loginTime: string;
          expireTime: string;
          currentDevice: string;
          kickoutSession: string;
          kickoutUser: string;
          kickoutSessionConfirm: string;
          kickoutUserConfirm: string;
          kickoutSuccess: string;
          tip: string;
        };
        log: {
          tabOper: string;
          tabLogin: string;
          userName: string;
          module: string;
          operType: string;
          status: string;
          startDate: string;
          endDate: string;
          request: string;
          ip: string;
          duration: string;
          operTime: string;
          detail: string;
          detailTitle: string;
          methodName: string;
          params: string;
          errorMsg: string;
          logType: string;
          msg: string;
          browser: string;
          os: string;
          loginTime: string;
          retainTip: string;
        };
        manageDept: {
          title: string;
          deptName: string;
          parent: string;
          root: string;
          orderNum: string;
          leader: string;
          phone: string;
          email: string;
          addDept: string;
          editDept: string;
          addChild: string;
          formDeptName: string;
          selectParent: string;
          deleteConfirm: string;
          ruleEmail: string;
        };
        managePost: {
          title: string;
          postCode: string;
          postName: string;
          orderNum: string;
          remark: string;
          addPost: string;
          editPost: string;
          formPostCode: string;
          formPostName: string;
          codeExample: string;
          deleteConfirm: string;
          batchDeleteConfirm: string;
        };
        cache: {
          tabCaches: string;
          tabRedis: string;
          localTip: string;
          name: string;
          location: string;
          locLocal: string;
          locShared: string;
          size: string;
          view: string;
          clear: string;
          clearConfirm: string;
          clearSuccess: string;
          clearAll: string;
          clearAllConfirm: string;
          clearAllSuccess: string;
          entriesTitle: string;
          entriesTip: string;
          keyword: string;
          keywordPlaceholder: string;
          key: string;
          value: string;
          ttl: string;
          ttlForever: string;
          consistent: string;
          consistentYes: string;
          consistentNo: string;
          deleteConfirm: string;
          deleteSuccess: string;
          redisDisabled: string;
          redisError: string;
          redisVersion: string;
          redisMemory: string;
          redisClients: string;
          redisKeys: string;
          redisHitRate: string;
          redisScanTip: string;
          type: string;
          readOnly: string;
          viewValue: string;
          valueTitle: string;
          valueHidden: string;
          valueEmpty: string;
          truncated: string;
          names: {
            dict: string;
            config: string;
            dept: string;
            menu: string;
            limit: string;
            loginFail: string;
            loginLock: string;
            captcha: string;
          };
          descs: {
            dict: string;
            config: string;
            dept: string;
            menu: string;
            limit: string;
            loginFail: string;
            loginLock: string;
            captcha: string;
          };
        };
        monitor: {
          serverTip: string;
          updatedAt: string;
          autoRefresh: string;
          cpu: string;
          cores: string;
          load: string;
          memory: string;
          heap: string;
          threads: string;
          threadDetail: string;
          server: string;
          os: string;
          host: string;
          disk: string;
          jvm: string;
          javaVersion: string;
          startTime: string;
          uptime: string;
          uptimeValue: string;
          processCpu: string;
          nonHeap: string;
          gcValue: string;
          jvmArgs: string;
          pool: string;
          poolName: string;
          poolActive: string;
          poolIdle: string;
          poolMax: string;
          poolWaiting: string;
          redisDisabled: string;
          redisKeys: string;
        };
        gen: {
          title: string;
          tip: string;
          import: string;
          importTitle: string;
          importSelect: string;
          importSuccess: string;
          importTip: string;
          batchDownload: string;
          download: string;
          downloadFailed: string;
          preview: string;
          previewTitle: string;
          sync: string;
          syncConfirm: string;
          syncSuccess: string;
          deleteConfirm: string;
          selectFirst: string;
          keyword: string;
          keywordPlaceholder: string;
          tableName: string;
          tableComment: string;
          className: string;
          path: string;
          moduleName: string;
          moduleNameTip: string;
          businessName: string;
          businessNameTip: string;
          functionName: string;
          parentMenu: string;
          parentMenuTip: string;
          menuIcon: string;
          options: string;
          enableExport: string;
          dataScope: string;
          dataScopeTip: string;
          pathTip: string;
          updateTime: string;
          editTitle: string;
          basic: string;
          columns: string;
          columnsTip: string;
          columnName: string;
          columnType: string;
          columnComment: string;
          javaField: string;
          javaType: string;
          list: string;
          query: string;
          queryType: string;
          form: string;
          required: string;
          htmlType: string;
          dictCode: string;
          saveSuccess: string;
          copy: string;
          copied: string;
          html: {
            input: string;
            textarea: string;
            number: string;
            select: string;
            radio: string;
            date: string;
            datetime: string;
            switch: string;
          };
          queryTypes: {
            EQ: string;
            LIKE: string;
            BETWEEN: string;
          };
        };
        impersonate: {
          action: string;
          confirm: string;
          bar: string;
          remaining: string;
          exit: string;
          expired: string;
          onlineTag: string;
          byShort: string;
        };
        userCenter: {
          pwdResetTitle: string;
          pwdResetTip: string;
          dept: string;
          posts: string;
          title: string;
          tabProfile: string;
          tabPassword: string;
          userName: string;
          roles: string;
          createTime: string;
          nickName: string;
          gender: string;
          phone: string;
          email: string;
          changeAvatar: string;
          removeAvatar: string;
          avatarTypeError: string;
          avatarTooLarge: string;
          myMessages: string;
          oldPassword: string;
          newPassword: string;
          confirmPassword: string;
          formOldPassword: string;
          formNewPassword: string;
          formConfirmPassword: string;
          rulePassword: string;
          ruleConfirm: string;
          ruleNickName: string;
          rulePhone: string;
          ruleEmail: string;
          passwordTip: string;
          passwordChanged: string;
        };
        welcome: {
          morning: string;
          noon: string;
          afternoon: string;
          evening: string;
          night: string;
          unreadSummary: string;
          unreadNotices: string;
          noUnread: string;
          shortcuts: string;
        };
        notice: {
          title: string;
          noticeTitle: string;
          noticeType: string;
          noticeLevel: string;
          scope: string;
          scopeAll: string;
          scopeRole: string;
          roles: string;
          status: string;
          statusDraft: string;
          statusPublished: string;
          statusRevoked: string;
          top: string;
          publishTime: string;
          expireTime: string;
          expireTip: string;
          readStat: string;
          creator: string;
          content: string;
          addNotice: string;
          editNotice: string;
          saveDraft: string;
          saveAndPublish: string;
          publish: string;
          revoke: string;
          preview: string;
          publishConfirm: string;
          revokeConfirm: string;
          publishSuccess: string;
          revokeSuccess: string;
          batchDeleteConfirm: string;
          formTitle: string;
          formRoles: string;
          formContent: string;
          readers: string;
          reader: string;
          nickName: string;
          readTime: string;
          editorPlaceholder: string;
          imageTooLarge: string;
          popup: string;
          popupLabel: string;
          popupTip: string;
        };
        notify: {
          title: string;
          tabNotice: string;
          tabMessage: string;
          readAll: string;
          viewAll: string;
          empty: string;
          unread: string;
          read: string;
          onlyUnread: string;
          top: string;
          noticeTitle: string;
          noticeType: string;
          noticeLevel: string;
          publisher: string;
          publishTime: string;
          category: string;
          content: string;
          time: string;
          markRead: string;
          view: string;
          status: string;
          batchDeleteConfirm: string;
          readAllSuccess: string;
          popupConfirm: string;
          popupRemaining: string;
        };
        config: {
          title: string;
          configName: string;
          configKey: string;
          configValue: string;
          valueType: string;
          flags: string;
          remark: string;
          updateTime: string;
          builtin: string;
          custom: string;
          sensitive: string;
          public: string;
          true: string;
          false: string;
          keyword: string;
          keywordPlaceholder: string;
          addConfig: string;
          editConfig: string;
          batchDeleteConfirm: string;
          refreshCache: string;
          refreshCacheSuccess: string;
          formConfigKey: string;
          ruleConfigKey: string;
          formConfigName: string;
          ruleJson: string;
          keepSecret: string;
          sensitiveTip: string;
          publicTip: string;
        };
        dict: {
          typeTitle: string;
          dataTitle: string;
          dictCode: string;
          dictName: string;
          status: string;
          remark: string;
          enabled: string;
          disabled: string;
          builtin: string;
          addType: string;
          editType: string;
          deleteTypeConfirm: string;
          typeKeyword: string;
          refreshCache: string;
          refreshCacheSuccess: string;
          formDictCode: string;
          ruleDictCode: string;
          formDictName: string;
          dictValue: string;
          labelZh: string;
          labelEn: string;
          preview: string;
          tagType: string;
          orderNum: string;
          defaultFlag: string;
          yes: string;
          addData: string;
          editData: string;
          dataKeyword: string;
          batchDeleteConfirm: string;
          selectTypeFirst: string;
          formDictValue: string;
          formLabelZh: string;
          formLabelEn: string;
        };
        job: {
          title: string;
          jobName: string;
          handlerName: string;
          jobParams: string;
          cronExpression: string;
          misfirePolicy: string;
          concurrent: string;
          status: string;
          alertEmails: string;
          remark: string;
          nextFireTime: string;
          statusRunning: string;
          statusPaused: string;
          misfireFireNow: string;
          misfireDoNothing: string;
          allowConcurrent: string;
          disallowConcurrent: string;
          addJob: string;
          editJob: string;
          runOnce: string;
          runConfirm: string;
          runSuccess: string;
          logs: string;
          pauseSuccess: string;
          resumeSuccess: string;
          selectFirst: string;
          batchDeleteConfirm: string;
          formJobName: string;
          formHandler: string;
          formStatus: string;
          formParams: string;
          formCron: string;
          formAlertEmails: string;
          formRemark: string;
          cronTip: string;
          cronNextTimes: string;
          cronInvalid: string;
          emailInvalid: string;
          logTitle: string;
          logStatus: string;
          logSuccess: string;
          logFailed: string;
          logRunning: string;
          triggerType: string;
          triggerScheduled: string;
          triggerManual: string;
          startTime: string;
          endTime: string;
          duration: string;
          serverName: string;
          resultMsg: string;
          expandToView: string;
          clearLogs: string;
          clearLogsConfirm: string;
          startDate: string;
          endDate: string;
        };
        demo: {
          product: {
            deptName: string;
            createBy: string;
            title: string;
            productName: string;
            category: string;
            price: string;
            stock: string;
            status: string;
            remark: string;
            createTime: string;
            priceRange: string;
            minPrice: string;
            maxPrice: string;
            addProduct: string;
            editProduct: string;
            export: string;
            exportFailed: string;
            formProductName: string;
            formCategory: string;
            formStatus: string;
            formPrice: string;
            formStock: string;
            formRemark: string;
            ruleNameMax: string;
            ruleRemarkMax: string;
            selectFirst: string;
            batchDeleteConfirm: string;
            createTimeRange: string;
            startDate: string;
            endDate: string;
          };
        };
      };
      form: {
        required: string;
        userName: FormMsg;
        phone: FormMsg;
        pwd: FormMsg;
        confirmPwd: FormMsg;
        code: FormMsg;
        email: FormMsg;
      };
      dropdown: Record<Global.DropdownKey, string>;
      icon: {
        themeConfig: string;
        themeSchema: string;
        lang: string;
        fullscreen: string;
        fullscreenExit: string;
        reload: string;
        collapse: string;
        expand: string;
        pin: string;
        unpin: string;
      };
      datatable: {
        itemCount: string;
        fixed: {
          left: string;
          right: string;
          unFixed: string;
        };
      };
    };

    type GetI18nKey<T extends Record<string, unknown>, K extends keyof T = keyof T> = K extends string
      ? T[K] extends Record<string, unknown>
        ? `${K}.${GetI18nKey<T[K]>}`
        : K
      : never;

    type I18nKey = GetI18nKey<Schema>;

    type TranslateOptions<Locales extends string> = import('vue-i18n').TranslateOptions<Locales>;

    interface $T {
      (key: I18nKey): string;
      (key: I18nKey, plural: number, options?: TranslateOptions<LangType>): string;
      (key: I18nKey, defaultMsg: string, options?: TranslateOptions<I18nKey>): string;
      (key: I18nKey, list: unknown[], options?: TranslateOptions<I18nKey>): string;
      (key: I18nKey, list: unknown[], plural: number): string;
      (key: I18nKey, list: unknown[], defaultMsg: string): string;
      (key: I18nKey, named: Record<string, unknown>, options?: TranslateOptions<LangType>): string;
      (key: I18nKey, named: Record<string, unknown>, plural: number): string;
      (key: I18nKey, named: Record<string, unknown>, defaultMsg: string): string;
    }
  }

  /** Service namespace */
  namespace Service {
    /** Other baseURL key */
    type OtherBaseURLKey = 'demo';

    interface ServiceConfigItem {
      /** The backend service base url */
      baseURL: string;
      /** The proxy pattern of the backend service base url */
      proxyPattern: string;
    }

    interface OtherServiceConfigItem extends ServiceConfigItem {
      key: OtherBaseURLKey;
    }

    /** The backend service config */
    interface ServiceConfig extends ServiceConfigItem {
      /** Other backend service config */
      other: OtherServiceConfigItem[];
    }

    interface SimpleServiceConfig extends Pick<ServiceConfigItem, 'baseURL'> {
      other: Record<OtherBaseURLKey, string>;
    }

    /** The backend service response data */
    type Response<T = unknown> = {
      /** The backend service response code */
      code: string;
      /** The backend service response message */
      message: string;
      /** The backend service response data */
      data: T;
      /** The backend service response timestamp */
      timestamp?: number;
      /** The backend trace id, useful for troubleshooting */
      traceId?: string;
    };

    /** The demo backend service response data */
    type DemoResponse<T = unknown> = {
      /** The backend service response code */
      status: string;
      /** The backend service response message */
      message: string;
      /** The backend service response data */
      result: T;
    };
  }
}
