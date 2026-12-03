(function (angular) {
  'use strict';

  // Form controller for the composer modal (frozen form API, plan sec 3).
  angular.module('funglr.posts.text').controller('TextPostFormCtrl', [
    'fgPosts',
    '$uibModalInstance',
    'postType',
    function (fgPosts, $uibModalInstance, postType) {
      var form = this;
      form.fields = { title: '', subject: '', body: '', media: null };
      form.errors = [];
      form.titleMax = 120;
      form.bodyMax = 5000;

      form.submit = function () {
        try {
          var post = fgPosts.create(postType, form.fields);
          form.errors = [];
          $uibModalInstance.close(post);
        } catch (err) {
          if (err && err.code === 'VALIDATION') form.errors = err.details || [err.message];
          else if (err && err.code) form.errors = [err.message];
          else throw err;
        }
      };

      form.cancel = function () {
        $uibModalInstance.dismiss('cancel');
      };
    },
  ]);
})(window.angular);
