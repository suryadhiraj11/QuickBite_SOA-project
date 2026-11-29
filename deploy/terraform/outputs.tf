output "public_deployment_url" {
  description = "QuickBite URL after the HTTPS Compose stack is started."
  value       = "https://${azurerm_public_ip.app.fqdn}"
}

output "public_ip_address" {
  value = azurerm_public_ip.app.ip_address
}

output "deployment_domain" {
  value = azurerm_public_ip.app.fqdn
}

output "ssh_command" {
  value = "ssh ${var.admin_username}@${azurerm_public_ip.app.fqdn}"
}
