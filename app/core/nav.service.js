(function (angular) {
  'use strict';

  /**
   * fgNav: navigation entries, registered by each feature from its <f>.routes.js run block:
   *   fgNav.register({id, label, state, section: 'public'|'guest'|'user', order})
   * 'public' shows to everyone, 'guest' only when signed out, 'user' only when signed in.
   * list(section) returns copies sorted by order.
   */
  angular.module('funglr.core').factory('fgNav', [
    'FgError',
    function (FgError) {
      var SECTIONS = ['public', 'guest', 'user'];
      var entries = [];

      return {
        register: function (entry) {
          var e = entry || {};
          var ok = ['id', 'label', 'state'].every(function (k) {
            return typeof e[k] === 'string' && e[k];
          });
          if (!ok || SECTIONS.indexOf(e.section) < 0 || typeof e.order !== 'number') {
            throw new FgError('VALIDATION', 'A nav entry needs id, label, state, section (public|guest|user) and order');
          }
          if (entries.some(function (x) { return x.id === e.id; })) {
            throw new FgError('CONFLICT', 'Nav entry ' + e.id + ' is already registered');
          }
          entries.push({ id: e.id, label: e.label, state: e.state, section: e.section, order: e.order });
        },
        list: function (section) {
          return entries
            .filter(function (e) {
              return e.section === section;
            })
            .sort(function (a, b) {
              return a.order - b.order;
            })
            .map(function (e) {
              return angular.extend({}, e);
            });
        },
      };
    },
  ]);
})(window.angular);
