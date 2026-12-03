(function (angular) {
  'use strict';

  /** "My posts": the signed-in user's posts as a table, with a type filter and delete. */
  angular.module('funglr.dashboard').controller('FgDashboardController', [
    '$scope',
    'fgPosts',
    'fgPostTypes',
    'fgSession',
    'fgStore',
    function ($scope, fgPosts, fgPostTypes, fgSession, fgStore) {
      var vm = this;
      vm.filter = '';
      vm.error = '';
      vm.posts = [];
      vm.types = [];
      vm.rows = [];

      function label(type) {
        var def = fgPostTypes.get(type);
        return def && def.label ? def.label : type;
      }

      function refresh() {
        var uid = fgSession.currentUserId();
        var posts = uid ? fgPosts.listByOwner(uid) : [];
        posts.sort(function (a, b) {
          return b.createdAt - a.createdAt;
        });
        vm.posts = posts;
        var seen = {};
        vm.types = [];
        fgPostTypes
          .list()
          .map(function (d) {
            return d.type;
          })
          .concat(
            posts.map(function (p) {
              return p.type;
            })
          )
          .forEach(function (t) {
            if (!seen[t]) {
              seen[t] = true;
              vm.types.push({ type: t, label: label(t) });
            }
          });
        vm.rows = posts
          .filter(function (p) {
            return !vm.filter || p.type === vm.filter;
          })
          .map(function (p) {
            return { post: p, typeLabel: label(p.type) };
          });
      }

      vm.refresh = refresh;
      vm.setFilter = function (type) {
        vm.filter = type || '';
        refresh();
      };
      vm.remove = function (post) {
        vm.error = '';
        try {
          fgPosts.remove(post.id);
        } catch (err) {
          vm.error = err && err.message ? err.message : 'Could not delete the post';
        }
        refresh();
      };

      var off = fgStore.subscribe(refresh);
      $scope.$on('$destroy', off);
      refresh();
    },
  ]);
})(window.angular);
