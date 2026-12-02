(function (angular) {
  'use strict';

  /**
   * fgStore: synchronous record store over fgStorageAdapter. Each collection is one JSON array under
   * the key `funglr:v1:<collection>`. Reads go to storage every time, so a new injector over the same
   * storage (a reload) sees everything. Every record gets a string `id` and an epoch-ms `createdAt`.
   */
  angular.module('funglr.core').factory('fgStore', [
    'fgStorageAdapter',
    'FG_COLLECTIONS',
    'FgError',
    function (fgStorageAdapter, FG_COLLECTIONS, FgError) {
      var PREFIX = 'funglr:v1:';
      var subscribers = [];
      var lastTime = 0;
      var counter = 0;

      function key(col) {
        if (FG_COLLECTIONS.indexOf(col) < 0) {
          throw new FgError('VALIDATION', 'Unknown collection: ' + col);
        }
        return PREFIX + col;
      }

      function read(col) {
        var raw = fgStorageAdapter.getItem(key(col));
        if (!raw) return [];
        try {
          var parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }

      function write(col, records) {
        try {
          fgStorageAdapter.setItem(key(col), JSON.stringify(records));
        } catch (e) {
          throw new FgError('QUOTA', 'Browser storage is full; the change was not saved', e && e.message);
        }
        notify(col);
      }

      function notify(col) {
        subscribers.slice().forEach(function (fn) {
          fn(col);
        });
      }

      function copy(record) {
        return angular.copy(record);
      }

      // Strictly increasing per store instance, so records made in the same millisecond still sort.
      function now() {
        lastTime = Math.max(Date.now(), lastTime + 1);
        return lastTime;
      }

      function newId() {
        counter += 1;
        return Date.now().toString(36) + '-' + counter.toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      }

      return {
        list: function (col, pred) {
          var records = read(col);
          return pred ? records.filter(pred) : records;
        },
        get: function (col, id) {
          var found = read(col).filter(function (r) {
            return r.id === id;
          })[0];
          return found ? copy(found) : null;
        },
        // `data.createdAt` is kept when it is a number (fixtures use it to order records); otherwise now.
        insert: function (col, data) {
          var records = read(col);
          var record = angular.extend({}, copy(data || {}), {
            id: newId(),
            createdAt: data && typeof data.createdAt === 'number' ? data.createdAt : now(),
          });
          records.push(record);
          write(col, records);
          return copy(record);
        },
        update: function (col, id, patch) {
          var records = read(col);
          var index = records.findIndex(function (r) {
            return r.id === id;
          });
          if (index < 0) throw new FgError('NOT_FOUND', 'No ' + col + ' record ' + id);
          var current = records[index];
          records[index] = angular.extend({}, current, copy(patch || {}), { id: current.id, createdAt: current.createdAt });
          write(col, records);
          return copy(records[index]);
        },
        remove: function (col, id) {
          var records = read(col);
          var kept = records.filter(function (r) {
            return r.id !== id;
          });
          if (kept.length === records.length) return false;
          write(col, kept);
          return true;
        },
        removeWhere: function (col, pred) {
          var records = read(col);
          var kept = records.filter(function (r) {
            return !pred(r);
          });
          var removed = records.length - kept.length;
          if (removed) write(col, kept);
          return removed;
        },
        subscribe: function (fn) {
          subscribers.push(fn);
          return function unsubscribe() {
            subscribers = subscribers.filter(function (s) {
              return s !== fn;
            });
          };
        },
        reset: function () {
          FG_COLLECTIONS.forEach(function (col) {
            fgStorageAdapter.removeItem(key(col));
            notify(col);
          });
        },
      };
    },
  ]);
})(window.angular);
