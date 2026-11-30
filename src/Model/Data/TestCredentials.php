<?php

namespace Drupal\commerce_forumpay\Model\Data;

/**
 * Dto for test-credentials response
 */
class TestCredentials
{
    /**
     * Message
     *
     * @var string
     */
    private string $message;

    /**
     * Webhook Success
     *
     * @var string|null
     */
    private ?string $webhookSuccess;

    /**
     * Webhook Ping Response
     *
     * @var WebhookPingResponse|null
     */
    private ?WebhookPingResponse $webhookPingResponse;

    /**
     * Evaluated API key permissions status for Drupal.
     *
     * @var string|null
     */
    private ?string $permissionsStatus;

    /**
     * Raw enabled capability names from the /me API response.
     *
     * @var array|null
     */
    private ?array $permissions;

    /**
     * TestCredentials DTO constructor
     */
    public function __construct(
        string $message,
        ?string $webhookSuccess = null,
        ?WebhookPingResponse $webhookPingResponse = null,
        ?string $permissionsStatus = null,
        ?array $permissions = null
    ) {
        $this->message = $message;
        $this->webhookSuccess = $webhookSuccess;
        $this->webhookPingResponse = $webhookPingResponse;
        $this->permissionsStatus = $permissionsStatus;
        $this->permissions = $permissions;
    }

    /**
     * @return string
     */
    public function getMessage(): string
    {
        return $this->message;
    }

    /**
     * @return string|null
     */
    public function getWebhookSuccess(): ?string
    {
        return $this->webhookSuccess;
    }

    /**
     * @return WebhookPingResponse|null
     */
    public function getWebhookPingResponse(): ?WebhookPingResponse
    {
        return $this->webhookPingResponse;
    }

    /**
     * @return string|null
     */
    public function getPermissionsStatus(): ?string
    {
        return $this->permissionsStatus;
    }

    /**
     * @return array|null
     */
    public function getPermissions(): ?array
    {
        return $this->permissions;
    }

    /**
     * @return array
     */
    public function toArray(): array
    {
        return [
            'message' => $this->message,
            'webhookSuccess' => $this->webhookSuccess,
            'webhookPingResponse' => $this->webhookPingResponse?->toArray(),
            'permissionsStatus' => $this->permissionsStatus,
            'permissions' => $this->permissions,
        ];
    }
}
