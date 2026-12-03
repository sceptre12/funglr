(function (angular) {
  'use strict';

  var MAX_BYTES = 512 * 1024;

  function validate(fields) {
    var f = fields || {};
    var errors = [];
    if (!f.title || !String(f.title).trim()) errors.push('Title is required');
    var media = f.media;
    if (!media) {
      errors.push('An image is required');
    } else {
      if (!/^image\/.+/.test(String(media.mime || ''))) errors.push('The file must be an image');
      if (!(media.size <= MAX_BYTES)) errors.push('The image must be at most 512 KB');
    }
    return errors;
  }

  angular.module('funglr.posts.image').constant('FG_IMAGE_MAX_BYTES', MAX_BYTES);

  angular.module('funglr.posts.image').run([
    'fgPostTypes',
    function (fgPostTypes) {
      fgPostTypes.register('image', {
        label: 'Image',
        icon: 'glyphicon glyphicon-picture',
        formTemplateUrl: 'app/posts/image/image-form.html',
        formController: 'FgImagePostFormCtrl',
        bodyTemplateUrl: 'app/posts/image/image-body.html',
        validate: validate,
      });
    },
  ]);

  angular.module('funglr.posts.image').controller('FgImagePostFormCtrl', [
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
          form.errors = [];
          $uibModalInstance.close(post);
        } catch (err) {
          if (err && err.code === 'VALIDATION') form.errors = err.details || [err.message];
          else throw err;
        }
      };
      form.cancel = function () {
        $uibModalInstance.dismiss('cancel');
      };
    },
  ]);
})(window.angular);
