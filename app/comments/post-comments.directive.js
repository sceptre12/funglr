(function (angular) {
  'use strict';

  /**
   * <fg-post-comments post="post">: the comment list (oldest first) and an add form. The first
   * VISIBLE comments show inline; the rest sit in a uib-accordion group ("Show N more comments").
   */
  angular.module('funglr.comments').directive('fgPostComments', [
    'fgComments',
    'fgSession',
    'fgStore',
    'fgUsers',
    function (fgComments, fgSession, fgStore, fgUsers) {
      var VISIBLE = 3;
      return {
        restrict: 'E',
        scope: { post: '<' },
        templateUrl: 'app/comments/post-comments.html',
        controllerAs: 'cm',
        bindToController: true,
        controller: [
          '$scope',
          function ($scope) {
            var cm = this;
            cm.body = '';
            cm.errors = [];
            cm.maxBody = fgComments.MAX_BODY;
            cm.visible = [];
            cm.more = [];

            function refresh() {
              var all = cm.post ? fgComments.list(cm.post.id) : [];
              cm.count = all.length;
              cm.visible = all.slice(0, VISIBLE);
              cm.more = all.slice(VISIBLE);
            }

            cm.canAdd = function () {
              return !!fgSession.currentUserId();
            };
            cm.authorName = function (c) {
              return fgUsers.displayName(c.authorId);
            };
            cm.canRemove = function (c) {
              var uid = fgSession.currentUserId();
              return !!uid && (uid === c.authorId || (!!cm.post && uid === cm.post.ownerId));
            };
            function attempt(fn) {
              try {
                fn();
                cm.errors = [];
                return true;
              } catch (err) {
                if (!err || !err.code) throw err;
                cm.errors = err.details && err.details.length ? err.details : [err.message];
                return false;
              }
            }
            cm.add = function () {
              if (
                attempt(function () {
                  fgComments.add(cm.post.id, cm.body);
                })
              ) {
                cm.body = '';
              }
              refresh();
            };
            cm.remove = function (c) {
              attempt(function () {
                fgComments.remove(c.id);
              });
              refresh();
            };

            var off = fgStore.subscribe(function (col) {
              if (col === 'comments') refresh();
            });
            $scope.$on('$destroy', off);
            $scope.$watch(
              function () {
                return cm.post && cm.post.id;
              },
              refresh,
            );
          },
        ],
      };
    },
  ]);
})(window.angular);
