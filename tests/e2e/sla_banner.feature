Feature: SLA Status Banner and Reset
  As a system administrator
  I want to monitor SLA metrics and reset counters
  So that I can maintain service quality

  Background:
    Given the API is running
    And I have admin privileges

  Scenario: Check status banner when service is healthy
    When I request the status banner
    Then I should get a healthy status
    And the response should contain level "healthy"
    And the message should indicate normal operation

  Scenario: Check status banner when export success rate is low
    Given the document export success rate is 98%
    When I request the status banner
    Then I should get a warning status
    And the response should contain level "warning"
    And the message should indicate service delay

  Scenario: Check status banner when export latency is high
    Given the document export latency p95 is 6000ms
    When I request the status banner
    Then I should get a critical status
    And the response should contain level "critical"
    And the message should indicate service failure

  Scenario: Get SLA metrics snapshot
    When I request SLA metrics
    Then I should get metrics including:
      | metric | type |
      | form_spec_load_success_rate | number |
      | document_export_success_rate | number |
      | document_export_latency_ms_p95 | number |
      | draft_autosave_error_rate | number |
      | freshness_6h_rate | number |
      | major_change_2h_rate | number |
      | scrape_latency_ms_p95 | number |
      | push_count_user_day_p95 | number |

  Scenario: Reset SLA counters as admin
    Given I have admin privileges
    When I reset SLA counters
    Then I should get a success response
    And the status banner should return to healthy
    And the SLA metrics should be reset

  Scenario: Reset SLA counters without admin privileges
    Given I do not have admin privileges
    When I try to reset SLA counters
    Then I should get a 403 Forbidden response
    And the error code should be 1002
    And the message should indicate admin-only access



