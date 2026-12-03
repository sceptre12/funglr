(function (angular) {
  'use strict';

  /**
   * <fg-post-delete post="post"> renders a delete button only for the post's owner; clicking it
   * calls fgPosts.remove(post.id). Registered on funglr.posts.text; <fg-post-card> renders the slot.
   */
  angular.module('funglr.posts.text').directive('fgPostDelete', [
    'fgPosts',
    'fgSession',
    function (fgPosts, fgSession) {
      return {
        restrict: 'E',
        scope: { post: '<' },
        templateUrl: 'app/posts/delete/delete.html',
        controllerAs: 'del',
        bindToController: true,
        controller: function () {
          var del = this;
          del.error = null;
          del.isOwner = function () {
            var uid = fgSession.currentUserId();
            return !!(uid && del.post && del.post.ownerId === uid);
          };
          del.remove = function () {
            del.error = null;
            try {
              fgPosts.remove(del.post.id);
            } catch (err) {
              if (err && err.code) del.error = err.message;
              else throw err;
            }
          };
        },
      };
    },
  ]);
})(window.angular);
