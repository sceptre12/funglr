(function (angular) {
  'use strict';

  /**
   * <fg-post-card item="feedItem"> renders one FeedItem ({post, ownerName, sources}): a header, the
   * post type's body (ng-include of its bodyTemplateUrl; the body reads `post` and `card.item`) and
   * four slots, each bound as `post="card.item.post"`:
   *   <fg-post-delete post>  <fg-post-like post>  <fg-post-reblog post>  <fg-post-comments post>
   * A slot is rendered only when its directive is registered (fgPostDelete, fgPostLike, fgPostReblog,
   * fgPostComments), so a row adds a slot by registering the directive and never edits the card.
   */
  angular.module('funglr.core').directive('fgPostCard', [
    '$injector',
    'fgPostTypes',
    function ($injector, fgPostTypes) {
      var SLOTS = { delete: 'fgPostDelete', like: 'fgPostLike', reblog: 'fgPostReblog', comments: 'fgPostComments' };
      return {
        restrict: 'E',
        scope: { item: '<' },
        templateUrl: 'app/posts/card/card.html',
        controllerAs: 'card',
        bindToController: true,
        controller: [
          '$scope',
          function ($scope) {
            var card = this;
            card.slots = {};
            Object.keys(SLOTS).forEach(function (slot) {
              card.slots[slot] = $injector.has(SLOTS[slot] + 'Directive');
            });
            card.bodyTemplateUrl = function () {
              var def = card.item && card.item.post ? fgPostTypes.get(card.item.post.type) : null;
              return def && def.bodyTemplateUrl ? def.bodyTemplateUrl : null;
            };
            $scope.$watch(
              function () {
                return card.item && card.item.post;
              },
              function (post) {
                $scope.post = post;
              },
            );
          },
        ],
      };
    },
  ]);
})(window.angular);
