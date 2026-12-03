(function (angular) {
  'use strict';

  angular.module('funglr.posts.audio').controller('AudioFormCtrl', [
    'fgPosts',
    '$uibModalInstance',
    'postType',
    function (fgPosts, $uibModalInstance, postType) {
      var form = this;
      form.fields = { title: '', subject: '', body: '', media: null };
      form.errors = [];

      form.submit = function () {
        try {
          var post = fgPosts.create(postType, form.fields);
          $uibModalInstance.close(post);
        } catch (err) {
          if (err && err.code === 'VALIDATION') {
            form.errors = err.details || [err.message];
          } else {
            throw err;
          }
        }
      };

      form.cancel = function () {
        $uibModalInstance.dismiss('cancel');
      };
    },
  ]);
})(window.angular);
