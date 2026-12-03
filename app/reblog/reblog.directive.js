(function (angular) {
  'use strict';

  /** <fg-post-reblog post="post">: a reblog toggle with the count. Hidden for the post's owner and guests. */
  angular.module('funglr.reblog').directive('fgPostReblog', [
    'fgReblogs',
    'fgSession',
    function (fgReblogs, fgSession) {
      return {
        restrict: 'E',
        scope: { post: '<' },
        templateUrl: 'app/reblog/reblog.html',
        controllerAs: 'rb',
        bindToController: true,
        controller: function () {
          var rb = this;
          rb.count = function () {
            return fgReblogs.count(rb.post.id);
          };
          rb.reblogged = function () {
            return fgReblogs.isReblogged(rb.post.id);
          };
          rb.canReblog = function () {
            var uid = fgSession.currentUserId();
            return !!uid && uid !== rb.post.ownerId;
          };
          rb.toggle = function () {
            if (rb.reblogged()) fgReblogs.unreblog(rb.post.id);
            else fgReblogs.reblog(rb.post.id);
          };
        },
      };
    },
  ]);
})(window.angular);
