(function (angular) {
  'use strict';

  /** <fg-post-like post="post"> toggles the signed-in user's like on a post and shows the like count. */
  angular.module('funglr.likes').directive('fgPostLike', [
    'fgLikes',
    'fgSession',
    function (fgLikes, fgSession) {
      return {
        restrict: 'E',
        scope: { post: '<' },
        templateUrl: 'app/likes/post-like.html',
        controllerAs: 'like',
        bindToController: true,
        controller: function () {
          var like = this;
          like.liked = function () {
            return !!like.post && fgLikes.isLiked(like.post.id);
          };
          like.count = function () {
            return like.post ? fgLikes.count(like.post.id) : 0;
          };
          like.canToggle = function () {
            return !!like.post && !!fgSession.currentUserId();
          };
          like.toggle = function () {
            if (!like.canToggle()) return;
            if (fgLikes.isLiked(like.post.id)) fgLikes.unlike(like.post.id);
            else fgLikes.like(like.post.id);
          };
        },
      };
    },
  ]);
})(window.angular);
