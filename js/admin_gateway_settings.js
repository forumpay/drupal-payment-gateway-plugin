jQuery(document).ready(function($) {
  let baseUrl = '';
  if (!baseUrl) {
    const protocol = window.location.protocol;
    const host = window.location.host;
    baseUrl = protocol + "//" + host;
  }

  $('.padding-left-1-6-em').css('padding-left', '1.6em');
  $('#drupal_forumpay_api_test').css('margin', 0);

  const SECRET_MASK = '******';
  const INVALID_URL_ERROR_CODE = 4022;
  const $apiEnv = $('#edit-configuration-forumpay-api-url');
  const $override = $('#edit-configuration-forumpay-api-url-override');
  const $secret = $('#edit-configuration-forumpay-api-key');
  const $test = $('#drupal_forumpay_api_test');
  const normalizeUrl = (url) => (url || '').trim().replace(/\/+$/, '').toLowerCase();
  const savedApiEnv = normalizeUrl($apiEnv.val());
  const savedOverride = normalizeUrl($override.val());
  const $envChangeNotice = $('<p class="description form-item__description" style="display:none; color:#d63638;"></p>');
  $secret.closest('.form-item, .js-form-item').append($envChangeNotice);

  function envOrOverrideChanged() {
    return normalizeUrl($apiEnv.val()) !== savedApiEnv
      || normalizeUrl($override.val()) !== savedOverride;
  }

  function envChangeRequiresSecret() {
    if (!envOrOverrideChanged()) {
      return false;
    }
    const secretVal = ($secret.val() || '').trim();
    return secretVal === '' || secretVal === SECRET_MASK;
  }

  function syncEnvChangeUi() {
    const needsSecret = envChangeRequiresSecret();
    $envChangeNotice.text(needsSecret
      ? 'Enter your API Secret to change the API environment.'
      : ''
    ).toggle(needsSecret);
    $test.prop('disabled', needsSecret);
  }

  $apiEnv.on('change', syncEnvChangeUi);
  $override.on('change input', syncEnvChangeUi);
  $secret.on('input change', syncEnvChangeUi);
  $override.closest('form').on('submit', function (e) {
    if (!envChangeRequiresSecret()) {
      return;
    }
    e.preventDefault();
    syncEnvChangeUi();
    $secret.focus();
    return false;
  });
  syncEnvChangeUi();

  const fields = [
    'accept-underpayment',
    'accept-overpayment',
  ];

  function initializeFieldHandlers(field) {
    $(`[id^="edit-configuration-forumpay-${field}-main"]`).on( 'change', () => {
      togglePaymentOptions(field);
    });

    $(`[id^="edit-configuration-forumpay-${field}-modify-order-total"]`).on('change', () => {
      toggleModifyOrderDescription(field);
    });
  }

  function togglePaymentOptions(field) {
    const isChecked = $(`[id^="edit-configuration-forumpay-${field}-main"]`).is(':checked');

    $(`[id^="edit-configuration-forumpay-${field}-threshold"]`).closest('div').toggle(isChecked);

    $(`[id^="edit-configuration-forumpay-${field}-modify-order-total"]`).closest('div').toggle(isChecked);

    validateThreshold(field, isChecked);
    toggleModifyOrderDescription(field);
  }

  function validateThreshold(field, isChecked) {
    const thresholdElement = $(`[id^="edit-configuration-forumpay-${field}-threshold"]`);

    if(thresholdElement.length === 0) {
      return;
    }

    if (field === 'accept-underpayment' && isChecked) {
      thresholdElement.attr('pattern', '^(?!0+(\\.0{1,2})?$)(\\d{1,2})(\\.\\d{1,2})?$');
      thresholdElement.attr('title', 'Please enter a valid percentage between 0 and 100 or leave blank to accept any underpayment amount.');
    }

    if (field === 'accept-overpayment' && isChecked) {
      thresholdElement.attr('pattern', '^(?!0+(\\.0{1,2})?$)(\\d{1,2})(\\.\\d{1,2})?$');
      thresholdElement.attr('title', 'Please enter a valid percentage between 0 and 100 or leave blank to accept any overpayment amount.');
    }

    if (!isChecked) {
      thresholdElement.removeAttr('pattern');
      thresholdElement.removeAttr('title');
    }

    thresholdElement.on('blur', function () {
      const value = this.value.trim();

      if (!isNaN(value) && value !== '') {
        const floatValue = Number(value);
        const decimals = (value.split('.')[1] || '').length;

        if (decimals > 2) {
          this.value = floatValue.toFixed(2);
        }
      }

      if (/^0\d+/.test(value) || parseFloat(value) === 0) {
        this.value = 0;
      }
    });
  }

  function toggleModifyOrderDescription(field) {
    const isModifyOrderChecked = $(`[id^="edit-configuration-forumpay-${field}-modify-order-total"]`).is(':checked');
    const isModifyOrderVisible = $(`[id^="edit-configuration-forumpay-${field}-modify-order-total"]`).is(':visible');

    $(`[id^="edit-configuration-forumpay-${field}-modify-order-total-description"]`).closest('div').toggle(isModifyOrderVisible && isModifyOrderChecked);
    $(`[id^="edit-configuration-forumpay-${field}-modify-order-total-description"]`).prop('required', isModifyOrderVisible && isModifyOrderChecked);
  }

  fields.forEach(field => {
    togglePaymentOptions(field);
    initializeFieldHandlers(field);
  });

  function toggleMerchantNotice() {
    const value = $('[id^="edit-configuration-forumpay-network-processing-fee-paid-by"]').not('[id*="merchant-notice"]').val();
    $('#edit-configuration-forumpay-network-processing-fee-paid-by-merchant-notice').toggle(value === 'merchant');
  }

  toggleMerchantNotice();

  $('[id^="edit-configuration-forumpay-network-processing-fee-paid-by"]').not('[id*="merchant-notice"]').change(toggleMerchantNotice);

  function escapeHtml(text) {
    return $('<div>').text(text == null ? '' : String(text)).html();
  }

  function emphasizeSellPermission(text) {
    const phrase = 'Can perform Payments (can_sell)';
    const escapedPhrase = escapeHtml(phrase);
    const replacement = '<strong class="forumpay-test-emphasis">' +
      escapeHtml('Can perform Payments') + '</strong> (<code>can_sell</code>)';

    return escapeHtml(text).split(escapedPhrase).join(replacement);
  }

  function headingHtml(text) {
    return '<div class="forumpay-test-heading">' + escapeHtml(text) + '</div>';
  }

  function labeledRow(label, valueHtml) {
    return '<div><span class="forumpay-test-label">' + escapeHtml(label) +
      '</span> ' + valueHtml + '</div>';
  }

  const permissionNotices = {
    MISSING_PERMISSIONS: {
      messageClass: 'messages--error',
      text: 'This API key cannot sell. Create an API key with Can perform Payments (can_sell) enabled, then use that key here. Checkout will not work until then.',
    },
    EXCESS_PERMISSIONS: {
      messageClass: 'messages--warning',
      text: 'This API key has more permissions than Drupal needs. Create a new API key with only Can perform Payments (can_sell), then use that key here.',
    },
    UNKNOWN: {
      messageClass: 'messages--warning',
      text: 'API key permissions could not be verified.',
    },
  };

  function buildPermissionsNoticeHtml(permissionsStatus, permissions) {
    const notice = permissionNotices[permissionsStatus];
    if (!notice) {
      return '';
    }

    const chips = Array.isArray(permissions) && permissions.length > 0
      ? permissions.map(function (permission) {
          return '<code class="forumpay-permission-chip">' +
            escapeHtml(permission) + '</code>';
        }).join('')
      : '<em>' + escapeHtml('none') + '</em>';
    const enabledHtml = Array.isArray(permissions)
      ? '<div class="forumpay-permissions-list">' +
        '<div class="forumpay-test-label">' +
        escapeHtml('Enabled permissions:') + '</div>' +
        '<div class="forumpay-permission-chips">' + chips + '</div>' +
        '</div>'
      : '';

    return '<div class="messages ' + notice.messageClass + '">' +
      headingHtml('API Key Permissions') +
      '<div>' + emphasizeSellPermission(notice.text) + '</div>' +
      enabledHtml +
      '</div>';
  }

  function buildConnectionHtml(response) {
    const message = response && response.message;
    const permissionsStatus = response && response.permissionsStatus;
    const credentialsOk = message === 'OK';
    const missingPermissions = permissionsStatus === 'MISSING_PERMISSIONS';
    const isSuccess = credentialsOk && !missingPermissions;
    const messageClass = missingPermissions
      ? 'messages--error'
      : (isSuccess ? 'messages--status' : 'messages--warning');
    const heading = missingPermissions
      ? 'API Test Failed'
      : (isSuccess ? 'API Test Successful' : 'API Test Results');
    const status = missingPermissions
      ? 'This API key cannot sell'
      : (isSuccess
        ? 'Connected to ForumPay successfully'
        : 'Connection issues detected');

    return '<div class="messages ' + messageClass + '">' +
      headingHtml(heading) +
      labeledRow('Server Response:', escapeHtml(message)) +
      labeledRow('API Status:', escapeHtml(status)) +
      '</div>';
  }

  // Delivery status values come from the ForumPay webhook notification (last_status).
  function webhookFailureReason(status, responseCode) {
    switch (status) {
      case 'ok':
        // Delivered with a 2xx response, but the body was not this shop's webhook reply
        return 'Wrong response body';
      case 'wrong_response_code':
        return responseCode ? 'Wrong response code (HTTP ' + responseCode + ')' : 'Wrong response code';
      case 'timeout':
        return 'Timeout';
      case 'connection_error':
        return 'Connection error';
      case 'system_error':
        return 'System error';
      default:
        return 'Unknown error';
    }
  }

  function buildWebhookHtml(response) {
    const webhookSuccess = response && response.webhookSuccess;
    const webhook = response && response.webhookPingResponse;
    if (!webhookSuccess || !webhook) {
      return '';
    }

    const isSuccess = webhookSuccess === 'OK';
    let html = '<div class="messages ' + (isSuccess ? 'messages--status' : 'messages--error') + '">' +
      headingHtml(isSuccess ? 'Webhook Test Successful' : 'Webhook Test Failed') +
      labeledRow('Webhook responded:', escapeHtml(webhookSuccess));

    if (isSuccess) {
      return html + '</div>';
    }

    html += labeledRow('Reason:', escapeHtml(webhookFailureReason(webhook.status, webhook.responseCode)));

    if (webhook.duration !== undefined && webhook.duration !== null) {
      html += labeledRow('Duration:', escapeHtml(webhook.duration) + ' ' + escapeHtml('seconds'));
    }

    if (webhook.webhookUrl) {
      html += labeledRow('Webhook URL:', escapeHtml(webhook.webhookUrl));
    }

    if (webhook.responseCode) {
      html += labeledRow('Response Code:', escapeHtml(webhook.responseCode));
    }

    if (webhook.responseBody) {
      html += labeledRow('Response Body:', escapeHtml(webhook.responseBody));
    }

    return html + '</div>';
  }

  function showTestResult(title, contentHtml) {
    const $content = $('<div class="forumpay-api-test-result"></div>').html(contentHtml);
    const dialog = Drupal.dialog($content.get(0), {
      title: title,
      width: 560,
      dialogClass: 'forumpay-api-test-dialog',
      buttons: [{
        text: Drupal.t('Close'),
        click: function () {
          dialog.close();
        }
      }]
    });
    dialog.showModal();
  }

  function formatErrorMessage(error) {
    if (error?.responseJSON?.code === INVALID_URL_ERROR_CODE) {
      return error.responseJSON.message;
    }

    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    const hours = String(now.getUTCHours()).padStart(2, '0');
    const minutes = String(now.getUTCMinutes()).padStart(2, '0');
    const seconds = String(now.getUTCSeconds()).padStart(2, '0');
    const currentDateTimeUTC = year + '-' + month + '-' + day + ' ' +
      hours + ':' + minutes + ':' + seconds + ' UTC';

    let message = '';

    if (error?.responseJSON?.code > 0) {
      message += error.responseJSON.code + ' - ';
    }

    message += error?.responseJSON?.message ??
      'Unknown error occurred. Please contact support.';
    message += '\n\nDate: ' + currentDateTimeUTC;

    if (error?.responseJSON?.cfray_id) {
      message += '\nRay Id: ' + error.responseJSON.cfray_id;
    }

    return message;
  }

  $('#drupal_forumpay_api_test').on('click', function(e) {
    e.preventDefault();

    if (envChangeRequiresSecret()) {
      syncEnvChangeUi();
      $secret.focus();
      return;
    }

    var $button = $(this);
    var originalText = $button.text();
    $button.prop('disabled', true);
    $button.text('Testing ...');

    $.ajax({
      url: baseUrl + "/forumpay-api?act=testCredentials",
      type: 'POST',
      contentType: 'application/json',
      dataType: 'json',
      data: JSON.stringify({
        apiEnv: $('#edit-configuration-forumpay-api-url').val(),
        apiKey: $('#edit-configuration-forumpay-api-user').val(),
        apiSecret: $('#edit-configuration-forumpay-api-key').val(),
        apiUrlOverride: $('#edit-configuration-forumpay-api-url-override').val(),
        webhookUrl: $('#edit-configuration-forumpay-webhook-url').val(),
      }),
      success: function(response) {
        $button.prop('disabled', false);
        $button.text(originalText);
        syncEnvChangeUi();

        showTestResult(
          'API Test Results',
          buildConnectionHtml(response) +
          buildPermissionsNoticeHtml(
            response && response.permissionsStatus,
            response && response.permissions
          ) +
          buildWebhookHtml(response)
        );
      },
      error: function(error) {
        $button.prop('disabled', false);
        $button.text(originalText);
        syncEnvChangeUi();
        showTestResult(
          'API Test Error',
          '<div class="messages messages--error">' +
          headingHtml('API Test Failed') +
          '<div>' +
          escapeHtml(formatErrorMessage(error)).replace(/\n/g, '<br>') +
          '</div></div>'
        );
      }
    });
  });
});
